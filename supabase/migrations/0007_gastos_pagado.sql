-- =============================================================================
--  HANGUK RUN 2026 · 0007: cuánto se ha pagado de cada gasto
--  Se ejecuta UNA vez en Supabase → SQL Editor, después de 0006 y ANTES de publicar el sitio
--  (el panel nuevo lee gastos.pagado).
--
--  • gastos.pagado: pesos que ya se pagaron de ese gasto, de 0 hasta el monto. Los gastos que ya
--    estaban registrados quedan en 0: los organizadores anotan lo que corresponda en el panel.
--  • gastos.categoria ya no se usa en el panel; la columna se queda para no perder lo registrado.
-- =============================================================================

alter table public.gastos
  add column pagado integer not null default 0,
  add constraint gastos_pagado_valido check (pagado between 0 and monto);
