-- =============================================================================
--  HANGUK RUN 2026 · 0005: queda registro de que cada corredor aceptó la carta responsiva
--  Se ejecuta UNA vez en Supabase → SQL Editor, después de 0004 (ver docs/data-model.md).
--
--  • ajustes.version_responsiva: la versión vigente del texto (la misma que CONFIG.responsiva.version).
--    Si los organizadores cambian el texto, cambian las dos (nueva migración o el SQL Editor).
--  • corredores.acepto_responsiva / version_responsiva: cuándo aceptó cada corredor y qué versión.
--    Las inscripciones anteriores a esta migración quedan en null (aceptaron sin que se guardara).
--  • confirmar_inscripcion ahora exige "aceptaResponsiva": true en CADA corredor y que la página
--    mande la versión vigente; si no, no guarda nada ('datos-invalidos', detalle 'responsiva' o
--    'responsiva-version').
-- =============================================================================

alter table public.ajustes add column version_responsiva text not null default '2026-12-22';

alter table public.corredores
  add column acepto_responsiva timestamptz,
  add column version_responsiva text;

-- Igual que en 0001, más las dos comprobaciones de la carta responsiva y las dos columnas nuevas.
create or replace function public.confirmar_inscripcion(datos jsonb)
returns table (id uuid, folio bigint, total integer, pagar_antes_de date)
language plpgsql security definer set search_path = ''
as $$
declare
  a public.ajustes;
  yo uuid := auth.uid();
  lista jsonb := datos -> 'corredores';
  cuantos integer;
  nums integer[];
  mios integer[];
  perdidos integer[];
  c jsonb;
  tel_ok text := '^[0-9]{10}$';
  nueva public.inscripciones;
  es_grupo boolean;
begin
  if yo is null then raise exception 'sin-sesion'; end if;
  select * into a from public.ajustes;
  if not a.inscripciones_abiertas then raise exception 'cerrado'; end if;
  if jsonb_typeof(lista) is distinct from 'array' then raise exception 'datos-invalidos' using detail = 'corredores'; end if;

  cuantos := jsonb_array_length(lista);
  if cuantos < 1 or cuantos > a.corredores_max then raise exception 'datos-invalidos' using detail = 'cantidad'; end if;
  es_grupo := cuantos > 1;

  -- La página debe mostrar el texto vigente: una versión vieja (página en caché) no cuenta como aceptación
  if (datos ->> 'versionResponsiva') is distinct from a.version_responsiva then
    raise exception 'datos-invalidos' using detail = 'responsiva-version';
  end if;

  -- Contacto
  if coalesce(datos ->> 'correo', '') !~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$' or length(datos ->> 'correo') > 120 then
    raise exception 'datos-invalidos' using detail = 'correo';
  end if;
  if coalesce(datos ->> 'telefono', '') !~ tel_ok then raise exception 'datos-invalidos' using detail = 'telefono'; end if;
  if es_grupo and (length(trim(coalesce(datos ->> 'grupo', ''))) not between 2 and 80
                   or length(trim(coalesce(datos ->> 'responsable', ''))) not between 5 and 80) then
    raise exception 'datos-invalidos' using detail = 'grupo';
  end if;

  -- Corredores
  for c in select * from jsonb_array_elements(lista) loop
    if (c -> 'aceptaResponsiva') is distinct from 'true'::jsonb then
      raise exception 'datos-invalidos' using detail = 'responsiva';
    end if;
    if jsonb_typeof(c -> 'numero') <> 'number'
       or length(trim(coalesce(c ->> 'nombre', ''))) not between 5 and 80
       or coalesce(c ->> 'edad', '') !~ '^[0-9]{1,3}$' or (c ->> 'edad')::int not between a.edad_min and a.edad_max
       or not ((c ->> 'sexo') = any (a.sexos))
       or not ((c ->> 'categoria') = any (a.categorias))
       or not ((c ->> 'talla') = any (a.tallas))
       or length(trim(coalesce(c ->> 'emergenciaNombre', ''))) not between 3 and 80
       or coalesce(c ->> 'emergenciaTelefono', '') !~ tel_ok then
      raise exception 'datos-invalidos' using detail = 'corredor ' || coalesce(c ->> 'numero', '?');
    end if;
  end loop;

  select array_agg((x ->> 'numero')::int) into nums from jsonb_array_elements(lista) x;
  if (select count(distinct v) from unnest(nums) v) <> cuantos then raise exception 'datos-invalidos' using detail = 'numeros repetidos'; end if;

  -- Cada número debe seguir apartado a mi nombre y sin vencer (se bloquean hasta terminar)
  select array_agg(numero) into mios from (
    select numero from public.numeros
    where numero = any (nums) and estado = 'apartado' and uid = yo and creado >= now() - make_interval(mins => a.minutos_apartado)
    for update
  ) t;
  select array_agg(v order by v) into perdidos from unnest(nums) v where not (v = any (coalesce(mios, '{}')));
  if perdidos is not null then
    raise exception 'numeros-ocupados' using detail = array_to_string(perdidos, ',');
  end if;

  insert into public.inscripciones (tipo, grupo, responsable, correo, telefono, total, pagar_antes_de, uid)
  values (
    case when es_grupo then 'Grupo' else 'Individual' end,
    case when es_grupo then trim(datos ->> 'grupo') end,
    case when es_grupo then trim(datos ->> 'responsable') end,
    lower(trim(datos ->> 'correo')),
    datos ->> 'telefono',
    a.precio * cuantos,
    (now() at time zone 'America/Mexico_City')::date + a.dias_para_pagar,
    yo
  ) returning * into nueva;

  insert into public.corredores (inscripcion_id, numero, nombre, edad, sexo, categoria, talla, emergencia_nombre, emergencia_telefono,
                                 acepto_responsiva, version_responsiva)
  select nueva.id, (x ->> 'numero')::int, trim(x ->> 'nombre'), (x ->> 'edad')::int, x ->> 'sexo', x ->> 'categoria', x ->> 'talla',
         trim(x ->> 'emergenciaNombre'), x ->> 'emergenciaTelefono', now(), a.version_responsiva
  from jsonb_array_elements(lista) x;

  update public.numeros set estado = 'confirmado', inscripcion_id = nueva.id where numero = any (nums);
  update public.tablero set estado = 'confirmado' where numero = any (nums);

  return query select nueva.id, nueva.folio, nueva.total, nueva.pagar_antes_de;
end $$;
