-- =============================================================================
--  HANGUK RUN 2026 · 0008: cuentas de apoyo (solo consulta) y fin de la página del Equipo Hanguk
--  Se ejecuta UNA vez en Supabase → SQL Editor, después de 0007 y ANTES de publicar el sitio
--  (el panel nuevo pregunta con mi_acceso() qué puede ver cada cuenta).
--
--  • apoyos: cuentas que entran al panel sencillo. Se dan de alta desde el SQL Editor (docs/publicar.md).
--  • mi_acceso(): 'organizador', 'apoyo' o null.
--  • faltan_de_pagar(): lo único que ve una cuenta de apoyo: inscripciones sin pagar con nombres,
--    números, teléfono, total y fecha límite. Sin correo, edad, contacto de emergencia, notas ni finanzas.
--    Las tablas siguen cerradas para ella.
--  • mi_equipo() se elimina: ya no hay páginas privadas del equipo. No se borra ninguna venta ni código.
-- =============================================================================

create table public.apoyos (
  user_id uuid primary key references auth.users (id) on delete cascade,
  nombre text not null default '',
  creado timestamptz not null default now()
);
-- Sin permisos ni políticas: solo la leen las funciones
alter table public.apoyos enable row level security;
revoke all on public.apoyos from anon, authenticated;

create function public.mi_acceso() returns text
language sql stable security definer set search_path = ''
as $$
  select case
    when public.es_organizador() then 'organizador'
    when exists (select 1 from public.apoyos a where a.user_id = auth.uid()) then 'apoyo'
  end
$$;

create function public.faltan_de_pagar()
returns table (folio bigint, nombre text, grupo text, corredores jsonb, telefono text, total integer, pagar_antes_de date, aviso boolean)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if public.mi_acceso() is null then raise exception 'sin-permiso'; end if;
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

revoke execute on function public.mi_acceso(), public.faltan_de_pagar() from public, anon;
grant execute on function public.mi_acceso(), public.faltan_de_pagar() to authenticated;

drop function public.mi_equipo(uuid);
