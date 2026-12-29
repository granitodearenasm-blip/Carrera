-- =============================================================================
--  HANGUK RUN 2026 · 0006: códigos de invitación para los negocios que venden inscripciones
--  Se ejecuta UNA vez en Supabase → SQL Editor, después de 0005 y ANTES de publicar el sitio
--  (el panel nuevo lee equipo.tipo).
--
--  • equipo.tipo: 'persona' (Equipo Hanguk, lo que ya existía) o 'negocio'. Comparten la tabla para
--    que un código no se repita y cada inscripción tenga un solo "quién la vendió" (equipo_id).
--  • validar_codigo(codigo): la página comprueba el código que escribe la persona antes de enviarlo,
--    para que un error de dedo no deje la venta sin contar.
--  • Los organizadores pueden corregir a mano quién vendió una inscripción.
--  • mi_equipo: los negocios no entran al ranking del equipo ni tienen página privada.
-- =============================================================================

alter table public.equipo add column tipo text not null default 'persona' check (tipo in ('persona', 'negocio'));
grant insert (tipo) on public.equipo to authenticated;

-- La regla "organizadores editan notas" (0001) ya limita los cambios a organizadores
grant update (equipo_id) on public.inscripciones to authenticated;

-- Nombre de quien tiene ese código (de una persona, solo el de pila), o null si no existe o está en pausa.
create function public.validar_codigo(codigo text)
returns text
language plpgsql stable security definer set search_path = ''
as $$
begin
  if auth.uid() is null then raise exception 'sin-sesion'; end if;
  return (
    select case when e.tipo = 'negocio' then trim(e.nombre) else split_part(trim(e.nombre), ' ', 1) end
      from public.equipo e
     where e.codigo = lower(trim(validar_codigo.codigo)) and e.activo);
end;
$$;

revoke execute on function public.validar_codigo(text) from public, anon;
grant execute on function public.validar_codigo(text) to authenticated;

-- Igual que en 0003, pero solo para personas.
create or replace function public.mi_equipo(clave uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  yo public.equipo;
begin
  if auth.uid() is null then raise exception 'sin-sesion'; end if;
  select * into yo from public.equipo e where e.clave = mi_equipo.clave and e.activo and e.tipo = 'persona';
  if yo.id is null then raise exception 'no-encontrado'; end if;

  return jsonb_build_object(
    'nombre', yo.nombre,
    'codigo', yo.codigo,
    'inscripciones', coalesce((
      select jsonb_agg(jsonb_build_object(
               'nombres', (select string_agg(split_part(trim(c.nombre), ' ', 1), ', ' order by c.numero) from public.corredores c where c.inscripcion_id = i.id),
               'corredores', (select count(*) from public.corredores c where c.inscripcion_id = i.id),
               'estado', i.estado_pago,
               'creado', i.creado) order by i.creado desc)
        from public.inscripciones i
       where i.equipo_id = yo.id and i.estado_pago <> 'cancelado'), '[]'::jsonb),
    'ranking', coalesce((
      select jsonb_agg(jsonb_build_object('nombre', r.nombre, 'corredores', r.corredores, 'yo', r.id = yo.id) order by r.corredores desc, r.nombre)
        from (select e.id, split_part(trim(e.nombre), ' ', 1) nombre,
                     (select count(*) from public.corredores c join public.inscripciones i on i.id = c.inscripcion_id
                       where i.equipo_id = e.id and i.estado_pago <> 'cancelado') corredores
                from public.equipo e where e.activo and e.tipo = 'persona') r), '[]'::jsonb),
    'total_carrera', (select count(*) from public.corredores c join public.inscripciones i on i.id = c.inscripcion_id where i.estado_pago <> 'cancelado')
  );
end;
$$;
