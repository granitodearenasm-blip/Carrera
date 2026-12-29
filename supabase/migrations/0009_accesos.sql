-- =============================================================================
--  HANGUK RUN 2026 · 0009: solicitudes de acceso al panel y permisos desde el panel
--  Se ejecuta UNA vez en Supabase → SQL Editor, después de 0008 y ANTES de publicar el sitio.
--
--  • solicitudes_acceso: quien crea su cuenta en /panel queda aquí hasta que la aprueben. No ve nada.
--  • organizadores.principal: las cuentas que ya existen quedan como principales. Solo ellas aprueban,
--    cambian permisos o quitan accesos, y nadie puede quitárselos a ellas desde el panel.
--  • mi_acceso(): 'principal', 'organizador', 'apoyo', 'pendiente' o null.
--  • solicitar_acceso(), listar_accesos(), cambiar_acceso().
-- =============================================================================

alter table public.organizadores add column principal boolean not null default false;
update public.organizadores set principal = true;

create table public.solicitudes_acceso (
  user_id uuid primary key references auth.users (id) on delete cascade,
  nombre text not null check (char_length(nombre) between 3 and 80),
  creado timestamptz not null default now()
);
-- Sin permisos ni políticas: solo la usan las funciones
alter table public.solicitudes_acceso enable row level security;
revoke all on public.solicitudes_acceso from anon, authenticated;

create or replace function public.mi_acceso() returns text
language sql stable security definer set search_path = ''
as $$
  select case
    when exists (select 1 from public.organizadores o where o.user_id = auth.uid() and o.principal) then 'principal'
    when public.es_organizador() then 'organizador'
    when exists (select 1 from public.apoyos a where a.user_id = auth.uid()) then 'apoyo'
    when exists (select 1 from public.solicitudes_acceso s where s.user_id = auth.uid()) then 'pendiente'
  end
$$;

-- Igual que en 0008, pero nombra los accesos permitidos: una cuenta 'pendiente' no debe pasar.
create or replace function public.faltan_de_pagar()
returns table (folio bigint, nombre text, grupo text, corredores jsonb, telefono text, total integer, pagar_antes_de date, aviso boolean)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if coalesce(public.mi_acceso(), '') not in ('principal', 'organizador', 'apoyo') then raise exception 'sin-permiso'; end if;
  return query
    select i.folio,
           coalesce(i.responsable, (select c.nombre from public.corredores c where c.inscripcion_id = i.id order by c.numero limit 1)),
           i.grupo,
           (select jsonb_agg(jsonb_build_object('numero', c.numero, 'nombre', c.nombre) order by c.numero) from public.corredores c where c.inscripcion_id = i.id),
           i.telefono, i.total, i.pagar_antes_de, i.pago_reportado is not null
      from public.inscripciones i
     where i.estado_pago = 'pendiente'
     order by i.pagar_antes_de, i.folio;
end;
$$;

create function public.solicitar_acceso(nombre text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  limpio text := regexp_replace(btrim(coalesce(solicitar_acceso.nombre, '')), '\s+', ' ', 'g');
begin
  -- Los visitantes que se inscriben tienen sesión anónima: no cuentan como cuenta
  if not exists (select 1 from auth.users u where u.id = auth.uid() and not coalesce(u.is_anonymous, false) and u.email is not null) then
    raise exception 'sin-sesion';
  end if;
  if char_length(limpio) not between 3 and 80 then raise exception 'datos-invalidos'; end if;
  if coalesce(public.mi_acceso(), 'pendiente') <> 'pendiente' then raise exception 'ya-tiene-acceso'; end if;
  insert into public.solicitudes_acceso as s (user_id, nombre) values (auth.uid(), limpio)
    on conflict (user_id) do update set nombre = excluded.nombre;
end;
$$;

create function public.listar_accesos()
returns table (user_id uuid, nombre text, correo text, acceso text, creado timestamptz)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if public.mi_acceso() is distinct from 'principal' then raise exception 'sin-permiso'; end if;
  return query
    select t.id, t.nom, u.email::text, t.acc, t.cre
      from (
        select o.user_id id, o.nombre nom, case when o.principal then 'principal' else 'organizador' end acc, o.creado cre from public.organizadores o
        union all
        select a.user_id, a.nombre, 'apoyo', a.creado from public.apoyos a
         where not exists (select 1 from public.organizadores o where o.user_id = a.user_id)
        union all
        select s.user_id, s.nombre, 'pendiente', s.creado from public.solicitudes_acceso s
         where not exists (select 1 from public.organizadores o where o.user_id = s.user_id)
           and not exists (select 1 from public.apoyos a where a.user_id = s.user_id)
      ) t
      join auth.users u on u.id = t.id
     order by t.cre;
end;
$$;

-- nuevo: 'organizador' (todo el panel), 'apoyo' (solo consulta) o 'ninguno' (rechaza o quita el acceso)
create function public.cambiar_acceso(cuenta uuid, nuevo text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  quien text;
begin
  if public.mi_acceso() is distinct from 'principal' then raise exception 'sin-permiso'; end if;
  if nuevo is null or nuevo not in ('organizador', 'apoyo', 'ninguno') then raise exception 'datos-invalidos'; end if;
  -- Dos cambios a la vez no deben dejar la cuenta en dos tablas
  lock table public.organizadores, public.apoyos, public.solicitudes_acceso in share row exclusive mode;
  if exists (select 1 from public.organizadores o where o.user_id = cuenta and o.principal) then raise exception 'cuenta-principal'; end if;
  select t.nombre into quien
    from (select o.nombre, o.user_id from public.organizadores o
          union all select a.nombre, a.user_id from public.apoyos a
          union all select s.nombre, s.user_id from public.solicitudes_acceso s) t
   where t.user_id = cuenta limit 1;
  if not found then raise exception 'no-existe'; end if;

  delete from public.organizadores o where o.user_id = cuenta;
  delete from public.apoyos a where a.user_id = cuenta;
  delete from public.solicitudes_acceso s where s.user_id = cuenta;
  if nuevo = 'organizador' then insert into public.organizadores (user_id, nombre) values (cuenta, quien);
  elsif nuevo = 'apoyo' then insert into public.apoyos (user_id, nombre) values (cuenta, quien);
  end if;
end;
$$;

revoke execute on function public.solicitar_acceso(text), public.listar_accesos(), public.cambiar_acceso(uuid, text) from public, anon;
grant execute on function public.solicitar_acceso(text), public.listar_accesos(), public.cambiar_acceso(uuid, text) to authenticated;
