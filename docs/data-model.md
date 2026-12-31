# Modelo de datos (Supabase)

Esquema completo: [`supabase/migrations/`](../supabase/migrations/). Pruebas de comportamiento: `npm run check:db` (Postgres real en PGlite, con los roles de Supabase).

## Tablas

| Tabla | Qué guarda | Quién la lee | Quién la escribe |
|---|---|---|---|
| `ajustes` | Una fila: precio, rango de números, reservados, minutos de apartado, días para pagar, edades, categorías, tallas, si las inscripciones están abiertas y la versión vigente de la carta responsiva (`version_responsiva`, desde 0005) | Todos | Solo desde el SQL Editor |
| `tablero` | Espejo público de los números: `numero`, `estado` (`apartado`/`confirmado`), `creado`. Sin datos de nadie. En Realtime | Todos | Solo las funciones |
| `numeros` | La fuente de verdad privada: además, `uid` (sesión que lo apartó) e `inscripcion_id` | Nadie desde la página | Solo las funciones |
| `inscripciones` | Folio, tipo, grupo, responsable, correo, teléfono, total, estado de pago, fecha límite, notas y el pago que reportó el corredor (`pago_metodo`, `pago_referencia`, `pago_reportado`, desde 0002) | Organizadores | Funciones; los organizadores editan solo `notas` y `equipo_id` |
| `corredores` | Un registro por corredor: número, nombre, edad, rama, distancia, talla, contacto de emergencia y cuándo aceptó la carta responsiva y qué versión (`acepto_responsiva`, `version_responsiva`, desde 0005; null en las anteriores) | Organizadores | Solo las funciones |
| `organizadores` | Cuentas con todo el panel. `principal` (0009): además aprueba cuentas y cambia permisos, y no se puede quitar desde el panel | Cada organizador ve su fila | `cambiar_acceso`; `principal` solo desde el SQL Editor |
| `apoyos` | Cuentas que entran al panel sencillo, solo consulta (0008) | Nadie desde la página | `cambiar_acceso` |
| `solicitudes_acceso` | Cuentas creadas en `/panel` que esperan aprobación (0009): `nombre`, `creado`. No ven nada | Nadie desde la página | `solicitar_acceso`, `cambiar_acceso` |
| `equipo` | Los negocios que venden inscripciones con su código (`tipo` = `negocio`, 0006): `nombre`, `codigo` (se escribe en el paso 4 o llega con el link `/?ref=codigo`), `activo`. Las filas `tipo` = `persona` son del Equipo Hanguk (0003), que ya no se usa: se conservan por sus ventas. `inscripciones.equipo_id` dice quién vendió cada inscripción; el organizador puede corregirlo | Organizadores | Organizadores |
| `reservas` | Números guardados para patrocinadores y alianzas (0010): `numero`, `para`. Salen ocupados en el tablero, no vencen y, mientras sigan aquí, un disparador (`conservar_reservado`) impide liberarlos | Organizadores | `reservar_numeros`, `liberar_reservas` |
| `patrocinios` | Dinero de patrocinadores (0003): `patrocinador`, `monto`, `estado` (`comprometido`/`cobrado`), `notas` | Organizadores | Organizadores |
| `gastos` | Gastos de la carrera (0003): `concepto`, `monto` y `pagado` (0007: cuánto se ha pagado, de 0 al monto). `categoria` y `fecha` ya no se muestran | Organizadores | Organizadores |

Un apartado vencido sigue en `tablero` con su hora: la página lo trata como libre (pasaron más de `minutos_apartado`) y el siguiente que lo aparte lo reemplaza.

## Funciones (RPC)

Todas son `security definer` con `search_path = ''`, y solo las ejecuta quien tiene sesión (anónima o del panel).

| Función | Qué hace | Errores (código en el mensaje) |
|---|---|---|
| `apartar_numero(n)` | Aparta `n` para quien llama, renueva su propio apartado o toma uno vencido. Devuelve la hora del servidor | `sin-sesion`, `cerrado`, `fuera-de-rango`, `ocupado`, `en-proceso` |
| `soltar_numero(n)` | Suelta un apartado propio o vencido. Los confirmados no se tocan | `sin-sesion` |
| `confirmar_inscripcion(datos)` | En una transacción: valida contacto y corredores, exige que **cada corredor** acepte la carta responsiva en su versión vigente (0005), comprueba que cada número siga apartado a tu nombre, **calcula el total** (`precio × corredores`), crea inscripción y corredores y confirma los números | `datos-invalidos` (detalle: campo; `responsiva` o `responsiva-version`), `numeros-ocupados` (detalle: lista), `cerrado`, `sin-sesion` |
| `cambiar_estado_pago(id, estado)` | Organizadores: `pendiente`/`pagado`/`cancelado`. Cancelar libera los números; una cancelada no se reactiva | `sin-permiso`, `ya-cancelada`, `no-existe` |
| `consultar_inscripcion(folio, correo)` | Página "Mi inscripción" (0002): con folio y correo devuelve folio, total, estado de pago, fecha límite, números y el pago reportado. Sin nombres ni teléfonos | `sin-sesion`, `no-encontrada` |
| `reportar_pago(folio, correo, metodo, referencia)` | El corredor avisa que pagó (0002): `transferencia` (referencia obligatoria, 4 a 80 caracteres) o `efectivo` (referencia opcional). Se puede corregir mientras siga pendiente. **No** marca pagado: eso lo hace un organizador | `sin-sesion`, `no-encontrada`, `ya-pagada`, `ya-cancelada`, `datos-invalidos` (detalle: `metodo` o `referencia`) |
| `atribuir_inscripcion(inscripcion, codigo)` | Justo después de confirmar (0003): liga la inscripción a la persona del equipo o negocio dueño del código. Solo quien la hizo, el primer día y una vez; un código que no existe no hace nada | `sin-sesion` |
| `validar_codigo(codigo)` | Comprueba el código que escribe la persona (0006): devuelve el nombre del negocio o el nombre de pila de quien invita, o null si no existe o está en pausa | `sin-sesion` |
| `mi_acceso()` | Qué panel abre la cuenta (0008, 0009): `principal`, `organizador`, `apoyo`, `pendiente` (no ve nada) o null | — |
| `solicitar_acceso(nombre)` | Una cuenta con correo pide entrar al panel (0009) | `sin-sesion`, `datos-invalidos`, `ya-tiene-acceso` |
| `listar_accesos()` | Cuenta principal (0009): solicitudes y cuentas con acceso, con nombre y correo | `sin-permiso` |
| `cambiar_acceso(cuenta, nuevo)` | Cuenta principal (0009): `organizador`, `apoyo` o `ninguno` (rechaza o quita). No toca a otra principal | `sin-permiso`, `datos-invalidos`, `cuenta-principal`, `no-existe` |
| `faltan_de_pagar()` | Lo único que ve una cuenta de apoyo (0008): inscripciones `pendiente` con folio, nombre, grupo, corredores (número y nombre), teléfono, total, fecha límite y si ya avisó de su pago. Sin correo, edad, contacto de emergencia ni notas | `sin-permiso` |
| `reservar_numeros(nums, para)` | Organizadores (0010): guarda hasta 200 números, todos o ninguno | `sin-permiso`, `datos-invalidos`, `fuera-de-rango`, `numeros-ocupados` (detalle: lista) |
| `asignar_reserva(n, datos)` | Organizadores (0010): crea la inscripción de cortesía (total 0, pagada) de un número reservado y devuelve su folio. No registra la carta responsiva | `sin-permiso`, `no-existe`, `ya-asignado`, `datos-invalidos` |
| `liberar_reservas(nums)` | Organizadores (0010): devuelve al público los que no tienen corredor | `sin-permiso`, `no-existe`, `ya-asignado` |
| `liberar_vencidas()` | Tarea automática (0004), cada 15 min con pg_cron; la página no la puede llamar. Cancela las inscripciones `pendiente` cuyo `pagar_antes_de` ya pasó (hora de CDMX) **y que no avisaron de su pago**, les deja una nota y libera sus números. También borra los apartados vencidos del tablero. Devuelve cuántas canceló | — |
| `es_organizador()` | ¿La sesión está en `organizadores`? | — |

`services/supabase/` traduce estos códigos a textos para la persona.

## Formato de `datos` en `confirmar_inscripcion`

```json
{
  "grupo": "Las Ardillas",
  "responsable": "Ana López",
  "correo": "ana@gmail.com",
  "telefono": "2221234567",
  "versionResponsiva": "2026-12-22",
  "corredores": [
    { "numero": 128, "nombre": "Ana López Pérez", "edad": "28", "sexo": "Femenino", "categoria": "5K", "talla": "M", "emergenciaNombre": "Luis López", "emergenciaTelefono": "2227654321", "aceptaResponsiva": true }
  ]
}
```

`grupo` y `responsable` solo cuentan con 2 corredores o más. Cualquier `total` que mande la página se ignora. `versionResponsiva` debe ser igual a `ajustes.version_responsiva` (= `CONFIG.responsiva.version`) y cada corredor debe traer `aceptaResponsiva: true`; si no, no se guarda nada.

## Migraciones aplicadas

| Archivo | Qué hace |
|---|---|
| `0001_inicial.sql` | Esquema inicial: tablas, permisos y funciones de apartar, confirmar y panel |
| `0002_reporte_pago.sql` | Columnas del pago reportado en `inscripciones`; funciones `consultar_inscripcion` y `reportar_pago` |
| `0003_equipo_finanzas.sql` | Tablas `equipo`, `patrocinios` y `gastos`; `inscripciones.equipo_id`; funciones `atribuir_inscripcion` y `mi_equipo` |
| `0004_liberar_vencidas.sql` | Función `liberar_vencidas` y su tarea `liberar-vencidas` en pg_cron (cada 15 min): libera los números de quien no pagó ni avisó a tiempo |
| `0005_carta_responsiva.sql` | `ajustes.version_responsiva`; `corredores.acepto_responsiva` y `version_responsiva`; `confirmar_inscripcion` exige la aceptación de cada corredor |
| `0006_codigos_negocios.sql` | `equipo.tipo` (persona o negocio); función `validar_codigo`; los organizadores corrigen `inscripciones.equipo_id`; `mi_equipo` solo para personas. Va **antes** de publicar el sitio |
| `0007_gastos_pagado.sql` | `gastos.pagado`: cuánto se ha pagado de cada gasto. Va **antes** de publicar el sitio |
| `0008_apoyo.sql` | Tabla `apoyos`; funciones `mi_acceso` y `faltan_de_pagar`; elimina `mi_equipo`. Va **antes** de publicar el sitio |
| `0009_accesos.sql` | Tabla `solicitudes_acceso`; `organizadores.principal` (las cuentas que ya existían quedan como principales); funciones `solicitar_acceso`, `listar_accesos` y `cambiar_acceso`; `mi_acceso` y `faltan_de_pagar` distinguen a las cuentas pendientes. Va **antes** de publicar el sitio |
| `0010_reservas.sql` | Tabla `reservas` y su disparador; funciones `reservar_numeros`, `asignar_reserva` y `liberar_reservas`. Va **antes** de publicar el sitio |

## Migraciones nuevas

1. Archivo nuevo `supabase/migrations/000N_descripcion.sql` (nunca editar los anteriores).
2. Actualizar esta página.
3. `npm run check:db` (agrega casos a `scripts/db/behaviour.mjs` si cambia una regla).
4. El dueño la ejecuta a mano en el SQL Editor.
