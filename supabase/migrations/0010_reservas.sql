-- =============================================================================
--  HANGUK RUN 2026 · 0010: números reservados para patrocinadores y alianzas
--  Se ejecuta UNA vez en Supabase → SQL Editor, después de 0009 y ANTES de publicar el sitio.
--
--  • reservas: números que un organizador guarda desde el panel, y para quién. En el tablero público
--    salen como ocupados (sin decir de quién son) y no vencen.
--  • asignar_reserva(): cuando ya se sabe quién corre, crea su inscripción de cortesía (total 0, pagada).
--  • Mientras un número esté en `reservas` no se libera: si se cancela esa inscripción, vuelve a quedar
--    reservado para el mismo patrocinador. Solo liberar_reservas() lo devuelve al público.
-- =============================================================================

create table public.reservas (
  numero integer primary key,
  para text not null check (char_length(para) between 2 and 80),
  creado timestamptz not null default now()
);
revoke all on public.reservas from anon, authenticated;
alter table public.reservas enable row level security;
grant select on public.reservas to authenticated;
create policy "organizadores leen reservas" on public.reservas for select to authenticated using (public.es_organizador());

-- Cancelar una inscripción (a mano o por plazo vencido) borra sus números: los reservados se quedan
create function public.conservar_reservado() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if exists (select 1 from public.reservas r where r.numero = old.numero) then return null; end if;
  return old;
end $$;
revoke execute on function public.conservar_reservado() from public, anon, authenticated;
create trigger conservar_reservado before delete on public.numeros for each row execute function public.conservar_reservado();
create trigger conservar_reservado before delete on public.tablero for each row execute function public.conservar_reservado();

-- ¿El número reservado ya tiene corredor?
create function public.reserva_asignada(n integer) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.numeros x join public.inscripciones i on i.id = x.inscripcion_id
                  where x.numero = n and i.estado_pago <> 'cancelado')
$$;
revoke execute on function public.reserva_asignada(integer) from public, anon, authenticated;

-- Todos o ninguno: si alguno está ocupado (o alguien lo está apartando), no reserva nada y dice cuáles
create function public.reservar_numeros(nums integer[], para text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  a public.ajustes;
  quien text := regexp_replace(btrim(coalesce(reservar_numeros.para, '')), '\s+', ' ', 'g');
  lista integer[];
  tomados integer[];
  perdidos integer[];
begin
  if not public.es_organizador() then raise exception 'sin-permiso'; end if;
  if char_length(quien) not between 2 and 80 then raise exception 'datos-invalidos' using detail = 'para'; end if;
  select array_agg(distinct v order by v) into lista from unnest(nums) v;
  if lista is null or cardinality(lista) > 200 then raise exception 'datos-invalidos' using detail = 'numeros'; end if;
  select * into a from public.ajustes;
  if exists (select 1 from unnest(lista) v where v is null or v < a.numero_min or v > a.numero_max or v = any (a.reservados)) then
    raise exception 'fuera-de-rango';
  end if;

  with nuevos as (
    insert into public.numeros as x (numero, estado, uid, creado)
    select v, 'confirmado', auth.uid(), now() from unnest(lista) v order by v
    on conflict (numero) do update set estado = 'confirmado', uid = excluded.uid, creado = excluded.creado, inscripcion_id = null
      where x.estado = 'apartado' and x.creado < now() - make_interval(mins => a.minutos_apartado)
    returning x.numero
  ) select array_agg(numero) into tomados from nuevos;
  select array_agg(v order by v) into perdidos from unnest(lista) v where not (v = any (coalesce(tomados, '{}')));
  if perdidos is not null then raise exception 'numeros-ocupados' using detail = array_to_string(perdidos, ','); end if;

  insert into public.tablero (numero, estado, creado) select v, 'confirmado', now() from unnest(lista) v
    on conflict (numero) do update set estado = 'confirmado', creado = excluded.creado;
  insert into public.reservas (numero, para) select v, quien from unnest(lista) v;
end $$;

-- Devuelve números al público. Los que ya tienen corredor no: primero se cancela su inscripción
create function public.liberar_reservas(nums integer[]) returns void
language plpgsql security definer set search_path = ''
as $$
declare mias integer[];
begin
  if not public.es_organizador() then raise exception 'sin-permiso'; end if;
  select array_agg(numero) into mias from (select numero from public.reservas where numero = any (nums) order by numero for update) t;
  if mias is null then raise exception 'no-existe'; end if;
  if exists (select 1 from unnest(mias) v where public.reserva_asignada(v)) then raise exception 'ya-asignado'; end if;
  delete from public.reservas where numero = any (mias);
  delete from public.tablero where numero = any (mias);
  delete from public.numeros where numero = any (mias);
end $$;

-- Pone corredor a un número reservado. Devuelve el folio. No registra la carta responsiva: la persona
-- no la aceptó en la página, así que se firma al entregar el kit.
create function public.asignar_reserva(n integer, datos jsonb) returns bigint
language plpgsql security definer set search_path = ''
as $$
declare
  a public.ajustes;
  r public.reservas;
  tel_ok text := '^[0-9]{10}$';
  nueva public.inscripciones;
begin
  if not public.es_organizador() then raise exception 'sin-permiso'; end if;
  select * into r from public.reservas where numero = n for update;
  if not found then raise exception 'no-existe'; end if;
  if public.reserva_asignada(n) then raise exception 'ya-asignado'; end if;
  select * into a from public.ajustes;
  if coalesce(datos ->> 'correo', '') !~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$' or length(datos ->> 'correo') > 120
     or coalesce(datos ->> 'telefono', '') !~ tel_ok
     or length(trim(coalesce(datos ->> 'nombre', ''))) not between 5 and 80
     or coalesce(datos ->> 'edad', '') !~ '^[0-9]{1,3}$' or (datos ->> 'edad')::int not between a.edad_min and a.edad_max
     or not coalesce((datos ->> 'sexo') = any (a.sexos), false)
     or not coalesce((datos ->> 'categoria') = any (a.categorias), false)
     or not coalesce((datos ->> 'talla') = any (a.tallas), false)
     or length(trim(coalesce(datos ->> 'emergenciaNombre', ''))) not between 3 and 80
     or coalesce(datos ->> 'emergenciaTelefono', '') !~ tel_ok then
    raise exception 'datos-invalidos';
  end if;

  insert into public.inscripciones (tipo, correo, telefono, total, estado_pago, pagar_antes_de, notas, uid)
  values ('Individual', lower(trim(datos ->> 'correo')), datos ->> 'telefono', 0, 'pagado',
          (now() at time zone 'America/Mexico_City')::date, 'Cortesía: ' || r.para, auth.uid())
  returning * into nueva;
  insert into public.corredores (inscripcion_id, numero, nombre, edad, sexo, categoria, talla, emergencia_nombre, emergencia_telefono)
  values (nueva.id, n, trim(datos ->> 'nombre'), (datos ->> 'edad')::int, datos ->> 'sexo', datos ->> 'categoria', datos ->> 'talla',
          trim(datos ->> 'emergenciaNombre'), datos ->> 'emergenciaTelefono');
  update public.numeros set inscripcion_id = nueva.id where numero = n;
  return nueva.folio;
end $$;

revoke execute on function public.reservar_numeros(integer[], text), public.liberar_reservas(integer[]), public.asignar_reserva(integer, jsonb) from public, anon;
grant execute on function public.reservar_numeros(integer[], text), public.liberar_reservas(integer[]), public.asignar_reserva(integer, jsonb) to authenticated;
