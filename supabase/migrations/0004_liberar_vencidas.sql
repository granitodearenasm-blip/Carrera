-- =============================================================================
--  HANGUK RUN 2026 · 0004: liberar en automático los números de quien no pagó a tiempo
--  Se ejecuta UNA vez en Supabase → SQL Editor, después de 0003 (ver docs/data-model.md).
--
--  • liberar_vencidas(): cancela las inscripciones pendientes cuyo plazo (pagar_antes_de, hora de
--    CDMX) ya pasó y que NO avisaron de su pago, y libera sus números. Las que avisaron se respetan:
--    un organizador revisa el banco y decide en el panel. También limpia los apartados de 6 minutos
--    que nadie confirmó, para que el tablero quede limpio.
--  • Corre sola cada 15 minutos con pg_cron. Si la base no tiene pg_cron (p. ej. PGlite en las
--    pruebas), la función queda creada pero sin programar.
--  • Nadie la llama desde la página: solo el programador de tareas (rol postgres).
-- =============================================================================

create function public.liberar_vencidas() returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  hoy date := (now() at time zone 'America/Mexico_City')::date;
  minutos integer := (select minutos_apartado from public.ajustes);
  vencidas uuid[];
begin
  -- for update: si un organizador la está marcando como pagada en ese momento, se espera y se respeta
  select array_agg(id) into vencidas from (
    select id from public.inscripciones
    where estado_pago = 'pendiente' and pagar_antes_de < hoy and pago_reportado is null
    for update
  ) t;

  if vencidas is not null then
    update public.inscripciones
      set estado_pago = 'cancelado', actualizado = now(),
          notas = trim(notas || E'\n' || 'Cancelada en automático: no se pagó a tiempo.')
      where id = any (vencidas);
    delete from public.tablero where numero in (select numero from public.numeros where inscripcion_id = any (vencidas));
    delete from public.numeros where inscripcion_id = any (vencidas);
  end if;

  -- Apartados que nadie confirmó (ya los trata como libres apartar_numero; aquí solo se limpian)
  delete from public.tablero t
    where t.estado = 'apartado' and t.creado < now() - make_interval(mins => minutos);
  delete from public.numeros n
    where n.estado = 'apartado' and n.creado < now() - make_interval(mins => minutos);

  return coalesce(array_length(vencidas, 1), 0);
end $$;

revoke execute on function public.liberar_vencidas() from public, anon, authenticated;

-- Programarla cada 15 minutos (cron.schedule con nombre reemplaza la tarea si ya existía)
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron with schema pg_catalog;
    execute $q$ select cron.schedule('liberar-vencidas', '*/15 * * * *', 'select public.liberar_vencidas()') $q$;
  else
    raise notice 'pg_cron no está disponible: liberar_vencidas() no quedó programada';
  end if;
end $$;
