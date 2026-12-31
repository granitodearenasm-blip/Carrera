// Comportamiento de supabase/migrations con roles reales y RLS en PGlite: lo que hace la página debe
// funcionar y el abuso debe fallar. `npm run check:db` (también parte de `npm run check`).
import fs from 'node:fs';
import path from 'node:path';
import { PGlite } from '@electric-sql/pglite';

const repo = process.cwd();
const db = await PGlite.create();
await db.exec(fs.readFileSync(new URL('./supabase-standin.sql', import.meta.url), 'utf8'));
const dir = path.join(repo, 'supabase/migrations');
for (const f of fs
  .readdirSync(dir)
  .filter((x) => x.endsWith('.sql'))
  .sort())
  await db.exec(fs.readFileSync(path.join(dir, f), 'utf8'));

const ANA = '00000000-0000-0000-0000-00000000000a'; // visitante anónima
const BETO = '00000000-0000-0000-0000-00000000000b'; // otro visitante
const ORG = '00000000-0000-0000-0000-0000000000f0'; // organizadora
await db.exec(`insert into auth.users (id, is_anonymous) values ('${ANA}', true), ('${BETO}', true), ('${ORG}', false);
               insert into public.organizadores (user_id, nombre, principal) values ('${ORG}', 'Panel', true);`);

let fallas = 0;
const como = async (user, sql) => {
  await db.exec(`reset role; select set_config('request.jwt.claim.sub', '${user ?? ''}', false); set role ${user ? 'authenticated' : 'anon'};`);
  try {
    return { ok: true, rows: (await db.query(sql)).rows };
  } catch (e) {
    return { ok: false, error: e.message, detail: e.detail };
  } finally {
    await db.exec('reset role');
  }
};
const espera = async (texto, user, sql, debeFuncionar, revisar) => {
  const r = await como(user, sql);
  const paso = r.ok === debeFuncionar && (!revisar || revisar(r));
  if (!paso) fallas++;
  console.log(`${paso ? 'OK  ' : 'FALLA'} ${texto}${r.ok ? '' : `  [${r.error.split('\n')[0]}${r.detail ? ` · ${r.detail}` : ''}]`}`);
  return r;
};
const corredor = (numero, extra = {}) => ({
  numero,
  nombre: 'Ana López Pérez',
  edad: '28',
  sexo: 'Femenino',
  categoria: '5K',
  talla: 'M',
  emergenciaNombre: 'Luis López',
  emergenciaTelefono: '2221234567',
  aceptaResponsiva: true,
  ...extra,
});
const inscripcion = (corredores, extra = {}) =>
  `select * from public.confirmar_inscripcion('${JSON.stringify({ correo: 'ana@example.com', telefono: '2227654321', versionResponsiva: '2026-12-22', corredores, ...extra }).replace(/'/g, "''")}'::jsonb)`;

console.log('— Lectura pública');
await espera('sin sesión se leen los ajustes', null, 'select precio from public.ajustes', true, (r) => r.rows[0].precio === 350);
await espera('sin sesión se lee el tablero', null, 'select * from public.tablero', true);
await espera('sin sesión NO se lee la tabla privada de números', null, 'select * from public.numeros', false);
await espera('sin sesión NO se puede apartar', null, 'select public.apartar_numero(10)', false);

console.log('— Apartar y soltar');
await espera('Ana aparta el 10', ANA, 'select public.apartar_numero(10)', true);
await espera(
  'el tablero muestra el 10 apartado, sin dueño',
  ANA,
  'select * from public.tablero',
  true,
  (r) => r.rows.length === 1 && r.rows[0].estado === 'apartado' && !('uid' in r.rows[0]),
);
await espera('Beto no puede apartar el 10 (en proceso)', BETO, 'select public.apartar_numero(10)', false, (r) => r.error.includes('en-proceso'));
await espera('Ana renueva su propio apartado', ANA, 'select public.apartar_numero(10)', true);
await espera('fuera de rango (701)', ANA, 'select public.apartar_numero(701)', false, (r) => r.error.includes('fuera-de-rango'));
await espera('Beto no puede soltar el apartado de Ana', BETO, 'select public.soltar_numero(10)', true);
await espera('…y el 10 sigue apartado', ANA, 'select estado from public.tablero where numero = 10', true, (r) => r.rows[0]?.estado === 'apartado');
await espera('nadie escribe el tablero directo', BETO, `insert into public.tablero values (11, 'confirmado', now())`, false);
await espera('nadie escribe números directo', BETO, `insert into public.numeros values (11, 'confirmado', '${BETO}', now())`, false);

console.log('— Vencimiento (6 minutos)');
await db.exec(`update public.numeros set creado = now() - interval '7 minutes' where numero = 10`);
await espera('Beto toma el 10 vencido', BETO, 'select public.apartar_numero(10)', true);
await espera('Ana ya no puede confirmar el 10', ANA, inscripcion([corredor(10)]), false, (r) => r.error.includes('numeros-ocupados') && r.detail === '10');

console.log('— Confirmar');
await espera('Ana aparta el 20 y el 21', ANA, 'select public.apartar_numero(20), public.apartar_numero(21)', true);
await espera(
  'datos inválidos (edad 8) no guardan nada',
  ANA,
  inscripcion([corredor(20, { edad: '8' }), corredor(21)], { grupo: 'Las Ardillas', responsable: 'Ana López' }),
  false,
  (r) => r.error.includes('datos-invalidos'),
);
await espera('un grupo sin nombre de grupo falla', ANA, inscripcion([corredor(20), corredor(21)]), false);
await espera(
  'un número que no es tuyo hace fallar todo',
  ANA,
  inscripcion([corredor(20), corredor(10)], { grupo: 'Las Ardillas', responsable: 'Ana López' }),
  false,
  (r) => r.detail === '10',
);
await espera(
  'si un corredor del grupo no aceptó la carta responsiva, no se guarda nada',
  ANA,
  inscripcion([corredor(20), corredor(21, { aceptaResponsiva: false })], { grupo: 'Las Ardillas', responsable: 'Ana López' }),
  false,
  (r) => r.detail === 'responsiva',
);
await espera(
  'sin aceptación (campo ausente) tampoco',
  ANA,
  inscripcion([corredor(20), corredor(21, { aceptaResponsiva: undefined })], { grupo: 'Las Ardillas', responsable: 'Ana López' }),
  false,
  (r) => r.detail === 'responsiva',
);
await espera(
  'una versión vieja de la carta (página en caché) no cuenta',
  ANA,
  inscripcion([corredor(20), corredor(21)], { grupo: 'Las Ardillas', responsable: 'Ana López', versionResponsiva: '2026-01-01' }),
  false,
  (r) => r.detail === 'responsiva-version',
);
await espera('nada quedó a medias', ORG, 'select count(*)::int n from public.inscripciones', true, (r) => r.rows[0].n === 0);
await espera(
  'Ana inscribe a su grupo; el total lo pone la base (2 × 350), aunque mande otro',
  ANA,
  inscripcion([corredor(20), corredor(21, { nombre: 'Carla Ruiz Díaz', sexo: 'Femenino' })], { grupo: 'Las Ardillas', responsable: 'Ana López', total: 1 }),
  true,
  (r) => r.rows[0].total === 700,
);
await espera(
  'cada corredor queda con la hora y la versión de la carta que aceptó',
  ORG,
  'select count(*)::int n from public.corredores where acepto_responsiva is not null and version_responsiva = $$2026-12-22$$',
  true,
  (r) => r.rows[0].n === 2,
);
await espera('el tablero ya marca el 20 confirmado', null, 'select estado from public.tablero where numero = 20', true, (r) => r.rows[0]?.estado === 'confirmado');
await espera('un confirmado no se puede apartar', BETO, 'select public.apartar_numero(20)', false, (r) => r.error.includes('ocupado'));
await espera('un confirmado no se puede soltar', ANA, 'select public.soltar_numero(20)', true);
await espera('…y sigue confirmado', null, 'select estado from public.tablero where numero = 20', true, (r) => r.rows[0]?.estado === 'confirmado');

console.log('— Datos personales');
await espera('Ana no puede leer inscripciones (ni la suya)', ANA, 'select count(*)::int n from public.inscripciones', true, (r) => r.rows[0].n === 0);
await espera('Beto no puede leer corredores', BETO, 'select count(*)::int n from public.corredores', true, (r) => r.rows[0].n === 0);
await espera('sin sesión no se leen inscripciones', null, 'select * from public.inscripciones', false);
await espera('la organizadora ve la inscripción y sus 2 corredores', ORG, 'select (select count(*) from public.corredores)::int n', true, (r) => r.rows[0].n === 2);
await espera('un visitante no cambia el estado de pago', ANA, `select public.cambiar_estado_pago((select id from public.inscripciones limit 1), 'pagado')`, false);
await espera('un visitante no edita el total', ANA, `update public.inscripciones set total = 0`, false);
await espera('…y el total sigue en 700', ORG, 'select total from public.inscripciones', true, (r) => r.rows[0].total === 700);

console.log('— Panel');
await espera('la organizadora marca pagado', ORG, `select public.cambiar_estado_pago((select id from public.inscripciones limit 1), 'pagado')`, true);
await espera('la organizadora edita notas', ORG, `update public.inscripciones set notas = 'Pagó en efectivo'`, true);
await espera('la organizadora no puede editar el total', ORG, `update public.inscripciones set total = 0`, false);
await espera('cancelar libera los números', ORG, `select public.cambiar_estado_pago((select id from public.inscripciones limit 1), 'cancelado')`, true);
await espera('…el 20 vuelve a estar libre en el tablero', null, 'select count(*)::int n from public.tablero where numero in (20, 21)', true, (r) => r.rows[0].n === 0);
await espera('…y Beto lo puede apartar', BETO, 'select public.apartar_numero(20)', true);
await espera('una cancelada no se reactiva', ORG, `select public.cambiar_estado_pago((select id from public.inscripciones limit 1), 'pagado')`, false);

console.log('— Mi inscripción: consultar y reportar el pago (0002)');
await espera('Ana aparta el 30', ANA, 'select public.apartar_numero(30)', true);
await espera('Ana se inscribe sola con el 30', ANA, inscripcion([corredor(30)]), true);
const folio = (await como(ORG, 'select folio from public.inscripciones where estado_pago = $$pendiente$$')).rows[0].folio;
const consulta = (correo) => `select * from public.consultar_inscripcion(${folio}, '${correo}')`;
const reporte = (metodo, ref, f = folio) => `select public.reportar_pago(${f}, 'ana@example.com', '${metodo}', ${ref === null ? 'null' : `'${ref}'`})`;
await espera('sin sesión no se consulta', null, consulta('ana@example.com'), false);
await espera(
  'con folio y correo (sin importar mayúsculas) ve su estado y sus números, sin datos personales',
  BETO,
  consulta('  ANA@example.com '),
  true,
  (r) => r.rows[0].estado_pago === 'pendiente' && r.rows[0].numeros.join() === '30' && r.rows[0].total === 350 && !('correo' in r.rows[0]) && !('telefono' in r.rows[0]),
);
await espera('con otro correo no encuentra nada', BETO, consulta('beto@example.com'), false, (r) => r.error.includes('no-encontrada'));
await espera('la búsqueda interna no se llama directo', BETO, `select public.inscripcion_por_folio(${folio}, 'ana@example.com')`, false);
await espera('transferencia sin referencia no se guarda', ANA, reporte('transferencia', null), false, (r) => r.detail === 'referencia');
await espera('un método inventado no se guarda', ANA, reporte('cripto', 'abc123'), false, (r) => r.detail === 'metodo');
await espera('folio que no existe', ANA, reporte('efectivo', null, 999999), false, (r) => r.error.includes('no-encontrada'));
await espera('Ana reporta su transferencia', ANA, reporte('transferencia', 'BBVA 0123456789'), true);
await espera(
  '…la consulta ya muestra el reporte, y sigue pendiente',
  ANA,
  consulta('ana@example.com'),
  true,
  (r) => r.rows[0].pago_metodo === 'transferencia' && r.rows[0].pago_referencia === 'BBVA 0123456789' && r.rows[0].pago_reportado && r.rows[0].estado_pago === 'pendiente',
);
await espera('efectivo sin referencia sí se guarda (corrige el reporte)', ANA, reporte('efectivo', null), true);
await espera(
  'la organizadora ve el reporte en el panel',
  ORG,
  'select pago_metodo from public.inscripciones where estado_pago = $$pendiente$$',
  true,
  (r) => r.rows[0].pago_metodo === 'efectivo',
);
await espera('un visitante no escribe el reporte directo', ANA, `update public.inscripciones set pago_metodo = 'efectivo'`, false);
await espera('la organizadora confirma el pago', ORG, `select public.cambiar_estado_pago((select id from public.inscripciones where folio = ${folio}), 'pagado')`, true);
await espera('una pagada ya no acepta reportes', ANA, reporte('transferencia', 'otra-ref'), false, (r) => r.error.includes('ya-pagada'));
await espera('…y la consulta dice pagado', BETO, consulta('ana@example.com'), true, (r) => r.rows[0].estado_pago === 'pagado');

console.log('— Equipo Hanguk y finanzas (0003)');
await espera('un visitante no ve al equipo', ANA, 'select count(*)::int n from public.equipo', true, (r) => r.rows[0].n === 0);
await espera('un visitante no da de alta miembros', ANA, `insert into public.equipo (nombre, codigo) values ('Yo', 'yo-mismo')`, false);
await espera('la organizadora da de alta a Sofía', ORG, `insert into public.equipo (nombre, codigo) values ('Sofía Ramírez', 'sofia') returning clave`, true);
await espera('la organizadora no escribe la clave privada', ORG, `update public.equipo set clave = gen_random_uuid()`, false);
const idAna = (await como(ORG, `select id from public.inscripciones where folio = ${folio}`)).rows[0].id;
await espera('Beto no atribuye la inscripción de Ana', BETO, `select public.atribuir_inscripcion('${idAna}', 'sofia')`, true);
await espera('…y sigue sin miembro', ORG, `select equipo_id from public.inscripciones where id = '${idAna}'`, true, (r) => r.rows[0].equipo_id === null);
await espera('un código inventado no hace nada', ANA, `select public.atribuir_inscripcion('${idAna}', 'nadie')`, true);
await espera('Ana atribuye su inscripción a Sofía', ANA, `select public.atribuir_inscripcion('${idAna}', ' SOFIA ')`, true);
await espera(
  '…y la organizadora lo ve',
  ORG,
  `select e.codigo from public.inscripciones i join public.equipo e on e.id = i.equipo_id where i.id = '${idAna}'`,
  true,
  (r) => r.rows[0]?.codigo === 'sofia',
);
await espera('un visitante no ve patrocinios', ANA, 'select count(*)::int n from public.patrocinios', true, (r) => r.rows[0].n === 0);
await espera('un visitante no registra gastos', ANA, `insert into public.gastos (concepto, monto) values ('Playeras', 100)`, false);
await espera(
  'la organizadora registra un patrocinio y un gasto',
  ORG,
  `with p as (insert into public.patrocinios (patrocinador, monto) values ('Trellum', 5000) returning 1) insert into public.gastos (concepto, monto) select 'Playeras', 1200 from p`,
  true,
);

console.log('— Pagos de los gastos (0007)');
const pagar = (n) => `update public.gastos set pagado = ${n} where concepto = 'Playeras' returning pagado`;
await espera('un gasto nuevo empieza sin pagar', ORG, `select pagado from public.gastos where concepto = 'Playeras'`, true, (r) => r.rows[0].pagado === 0);
await espera('la organizadora anota cuánto se ha pagado', ORG, pagar(500), true, (r) => r.rows[0].pagado === 500);
await espera('no se anota más de lo que cuesta', ORG, pagar(1201), false);
await espera('ni una cantidad negativa', ORG, pagar(-1), false);
await espera('un visitante no cambia lo pagado', ANA, pagar(1200), true, (r) => r.rows.length === 0);

console.log('— Códigos de negocios (0006)');
await espera('la organizadora da de alta un negocio', ORG, `insert into public.equipo (nombre, codigo, tipo) values ('Café El Moral', 'cafe-el-moral', 'negocio')`, true);
await espera('un código no se repite entre equipo y negocios', ORG, `insert into public.equipo (nombre, codigo, tipo) values ('Otro', 'sofia', 'negocio')`, false);
await espera('un tipo inventado no se guarda', ORG, `insert into public.equipo (nombre, codigo, tipo) values ('Otro', 'otro', 'banco')`, false);
const valida = (codigo) => `select public.validar_codigo('${codigo}') n`;
await espera('sin sesión no se comprueba un código', null, valida('sofia'), false);
await espera('un visitante comprueba el código del negocio (sin importar mayúsculas)', BETO, valida(' CAFE-EL-MORAL '), true, (r) => r.rows[0].n === 'Café El Moral');
await espera('…de una persona solo ve el nombre de pila', BETO, valida('sofia'), true, (r) => r.rows[0].n === 'Sofía');
await espera('…y un código inventado no devuelve nada', BETO, valida('nadie'), true, (r) => r.rows[0].n === null);
const vendio = (quien) => `update public.inscripciones set equipo_id = ${quien} where id = '${idAna}' returning equipo_id`;
await espera('un visitante no cambia quién vendió', ANA, vendio('null'), true, (r) => r.rows.length === 0);
await espera(
  'la organizadora corrige quién vendió',
  ORG,
  vendio(`(select id from public.equipo where codigo = 'cafe-el-moral')`),
  true,
  (r) => r.rows.length === 1 && r.rows[0].equipo_id !== null,
);
await espera('la organizadora pone en pausa el código', ORG, `update public.equipo set activo = false where codigo = 'cafe-el-moral'`, true);
await espera('…y deja de ser válido', BETO, valida('cafe-el-moral'), true, (r) => r.rows[0].n === null);

console.log('— Liberar en automático a quien no pagó (0004)');
const liberar = async (texto, esperadas) => {
  const n = (await db.query('select public.liberar_vencidas() n')).rows[0].n; // como el programador de tareas
  if (n !== esperadas) fallas++;
  console.log(`${n === esperadas ? 'OK  ' : 'FALLA'} ${texto} (${n})`);
};
await espera('Ana aparta el 40', ANA, 'select public.apartar_numero(40)', true);
await espera('…y se inscribe', ANA, inscripcion([corredor(40)]), true);
await espera('Beto aparta el 41', BETO, 'select public.apartar_numero(41)', true);
await espera('…y se inscribe', BETO, inscripcion([corredor(41)], { correo: 'beto@example.com' }), true);
const folioBeto = (await como(ORG, `select i.folio from public.inscripciones i join public.corredores c on c.inscripcion_id = i.id where c.numero = 41`)).rows[0].folio;
await espera('Beto avisa de su pago', BETO, `select public.reportar_pago(${folioBeto}, 'beto@example.com', 'efectivo', null)`, true);
await espera('un visitante no puede liberar', ANA, 'select public.liberar_vencidas()', false);
const plazo = (dias) =>
  db.exec(`update public.inscripciones i set pagar_antes_de = (now() at time zone 'America/Mexico_City')::date + ${dias}
           from public.corredores c where c.inscripcion_id = i.id and c.numero in (40, 41)`);
await plazo(0);
await liberar('el último día del plazo todavía no se libera nada', 0);
await plazo(-1);
await liberar('vencido el plazo, se cancela solo la que no avisó', 1);
await espera('…el 40 vuelve a estar libre en el tablero', null, 'select count(*)::int n from public.tablero where numero = 40', true, (r) => r.rows[0].n === 0);
await espera('…el 41 (avisó de su pago) sigue confirmado', null, 'select estado from public.tablero where numero = 41', true, (r) => r.rows[0]?.estado === 'confirmado');
await espera(
  '…la de Ana queda cancelada con nota para el panel',
  ORG,
  `select i.estado_pago, i.notas from public.inscripciones i join public.corredores c on c.inscripcion_id = i.id where c.numero = 40`,
  true,
  (r) => r.rows[0].estado_pago === 'cancelado' && r.rows[0].notas.includes('automático'),
);
await espera('…y Beto puede apartar el 40', BETO, 'select public.apartar_numero(40)', true);
await db.exec(`update public.numeros set creado = now() - interval '7 minutes' where numero = 40;
               update public.tablero set creado = now() - interval '7 minutes' where numero = 40;`);
await liberar('un apartado de más de 6 minutos se limpia del tablero', 0);
await espera('…el 40 ya no está en el tablero', null, 'select count(*)::int n from public.tablero where numero = 40', true, (r) => r.rows[0].n === 0);

console.log('— Cuentas de apoyo (0008)');
const APOYO = '00000000-0000-0000-0000-0000000000a0';
await db.exec(`insert into auth.users (id, is_anonymous) values ('${APOYO}', false); insert into public.apoyos (user_id, nombre) values ('${APOYO}', 'Apoyo');`);
const acceso = (quien, esperado) => espera(`acceso de la cuenta: ${esperado}`, quien, 'select public.mi_acceso() a', true, (r) => r.rows[0].a === esperado);
await acceso(ORG, 'principal');
await acceso(APOYO, 'apoyo');
await acceso(ANA, null);
const faltan = 'select * from public.faltan_de_pagar()';
await espera('apoyo ve solo a quienes faltan de pagar, sin correo ni emergencia', APOYO, faltan, true, (r) => {
  const texto = JSON.stringify(r.rows);
  const beto = r.rows.find((x) => Number(x.folio) === Number(folioBeto));
  return (
    beto?.corredores[0].numero === 41 &&
    beto.telefono === '2227654321' &&
    beto.aviso === true &&
    !r.rows.some((x) => Number(x.folio) === Number(folio)) &&
    !/example\.com|Luis|2221234567/.test(texto)
  );
});
await espera('la organizadora también puede consultarla', ORG, faltan, true);
await espera('un visitante no', ANA, faltan, false, (r) => r.error.includes('sin-permiso'));
await espera('sin sesión tampoco', null, faltan, false);
for (const t of ['inscripciones', 'corredores', 'gastos', 'patrocinios', 'equipo'])
  await espera(`apoyo no lee ${t}`, APOYO, `select count(*)::int n from public.${t}`, true, (r) => r.rows[0].n === 0);
await espera('apoyo no marca pagos', APOYO, `select public.cambiar_estado_pago((select id from public.inscripciones limit 1), 'pagado')`, false, (r) =>
  r.error.includes('sin-permiso'),
);
await espera('nadie se da acceso solo', ANA, `insert into public.apoyos (user_id) values ('${ANA}')`, false);
await espera('ya no hay páginas privadas del equipo', ORG, 'select public.mi_equipo(gen_random_uuid())', false);

console.log('— Solicitudes de acceso y permisos (0009)');
const [NUEVA, OTRA] = ['00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000c2'];
await db.exec(`insert into auth.users (id, email, is_anonymous) values ('${NUEVA}', 'nueva@example.com', false), ('${OTRA}', 'otra@example.com', false);`);
const cambiar = (cuenta, nuevo) => `select public.cambiar_acceso('${cuenta}', '${nuevo}')`;
const error = (codigo) => (r) => r.error.includes(codigo);
await espera('un visitante anónimo no pide acceso', ANA, `select public.solicitar_acceso('Ana López')`, false, error('sin-sesion'));
await espera('sin sesión tampoco', null, `select public.solicitar_acceso('Ana López')`, false);
await espera('el nombre es obligatorio', NUEVA, `select public.solicitar_acceso('  ')`, false, error('datos-invalidos'));
await espera('una cuenta nueva pide acceso', NUEVA, `select public.solicitar_acceso('  Nueva   Persona ')`, true);
await espera('…puede repetirlo sin duplicarse', NUEVA, `select public.solicitar_acceso('Nueva Persona')`, true);
await acceso(NUEVA, 'pendiente');
await espera('…y mientras no la aprueben NO ve a los corredores', NUEVA, faltan, false, error('sin-permiso'));
await espera('…ni las inscripciones', NUEVA, 'select count(*)::int n from public.inscripciones', true, (r) => r.rows[0].n === 0);
await espera('…ni la tabla de solicitudes', NUEVA, 'select * from public.solicitudes_acceso', false);
await espera('…ni se aprueba sola', NUEVA, cambiar(NUEVA, 'organizador'), false, error('sin-permiso'));
await espera('apoyo no aprueba', APOYO, cambiar(NUEVA, 'apoyo'), false, error('sin-permiso'));
await espera('la principal ve la solicitud con su correo', ORG, 'select * from public.listar_accesos()', true, (r) =>
  r.rows.some((x) => x.user_id === NUEVA && x.nombre === 'Nueva Persona' && x.correo === 'nueva@example.com' && x.acceso === 'pendiente'),
);
await espera('…y la aprueba', ORG, cambiar(NUEVA, 'apoyo'), true);
await acceso(NUEVA, 'apoyo');
await espera('…ya ve quienes faltan de pagar', NUEVA, faltan, true);
await espera('…pero no la lista completa', NUEVA, 'select count(*)::int n from public.inscripciones', true, (r) => r.rows[0].n === 0);
await espera('con acceso ya no se pide otra vez', NUEVA, `select public.solicitar_acceso('Nueva Persona')`, false, error('ya-tiene-acceso'));
await espera('la principal le da todo el panel', ORG, cambiar(NUEVA, 'organizador'), true);
await acceso(NUEVA, 'organizador');
await espera('…ve las inscripciones', NUEVA, 'select count(*)::int n from public.inscripciones', true, (r) => r.rows[0].n > 0);
await espera('…pero no la lista de accesos', NUEVA, 'select * from public.listar_accesos()', false, error('sin-permiso'));
await espera('…ni cambia permisos', NUEVA, cambiar(APOYO, 'ninguno'), false, error('sin-permiso'));
await espera('…ni se hace principal', NUEVA, `update public.organizadores set principal = true where user_id = '${NUEVA}'`, false);
await espera('la cuenta principal no se quita desde el panel', ORG, cambiar(ORG, 'ninguno'), false, error('cuenta-principal'));
await espera('un permiso que no existe se rechaza', ORG, cambiar(NUEVA, 'principal'), false, error('datos-invalidos'));
await espera('no se da acceso a quien no lo pidió', ORG, cambiar(OTRA, 'apoyo'), false, error('no-existe'));
await espera('se regresa a solo consulta', ORG, cambiar(NUEVA, 'apoyo'), true);
await acceso(NUEVA, 'apoyo');
await espera('…y se le quita el acceso', ORG, cambiar(NUEVA, 'ninguno'), true);
await acceso(NUEVA, null);
await espera('…deja de ver la lista', NUEVA, faltan, false, error('sin-permiso'));

console.log('— Números reservados (0010)');
const reservar = (nums, para = 'Trellum') => `select public.reservar_numeros('{${nums}}', '${para}')`;
const persona = {
  nombre: 'Rosa Díaz Luna',
  edad: '30',
  sexo: 'Femenino',
  categoria: '5K',
  talla: 'M',
  correo: 'Rosa@Example.com',
  telefono: '2221112233',
  emergenciaNombre: 'Luis Díaz',
  emergenciaTelefono: '2223334455',
};
const asignar = (n, extra = {}) => `select public.asignar_reserva(${n}, '${JSON.stringify({ ...persona, ...extra })}'::jsonb) f`;
const enTablero = (texto, n, estado) => espera(texto, null, `select estado from public.tablero where numero = ${n}`, true, (r) => r.rows[0]?.estado === estado);
const liberarRes = (nums) => `select public.liberar_reservas('{${nums}}')`;
await espera('un visitante no reserva', ANA, reservar('600'), false, error('sin-permiso'));
await espera('apoyo tampoco', APOYO, reservar('600'), false, error('sin-permiso'));
await espera('Ana aparta el 603', ANA, 'select public.apartar_numero(603)', true);
await espera('si uno está ocupado no se reserva ninguno', ORG, reservar('602,603'), false, (r) => r.error.includes('numeros-ocupados') && r.detail === '603');
await espera('…ni quedó el 602', null, 'select count(*)::int n from public.tablero where numero = 602', true, (r) => r.rows[0].n === 0);
await espera('fuera de rango no', ORG, reservar('700,701'), false, error('fuera-de-rango'));
await espera('la organizadora reserva 600, 601 y 602', ORG, reservar('600,601,602'), true);
await enTablero('…salen ocupados en la página', 600, 'confirmado');
await espera('…y nadie los aparta', ANA, 'select public.apartar_numero(600)', false, error('ocupado'));
await espera('un visitante no ve para quién son', ANA, 'select count(*)::int n from public.reservas', true, (r) => r.rows[0].n === 0);
await espera('sin sesión tampoco', null, 'select * from public.reservas', false);
await espera('un visitante no asigna', ANA, asignar(600), false, error('sin-permiso'));
await espera('datos incompletos no se guardan', ORG, asignar(600, { talla: null }), false, error('datos-invalidos'));
const cortesia = (await espera('se le pone corredor al 600', ORG, asignar(600), true)).rows[0].f;
await espera('…sin costo, pagada y con nota', ORG, `select total, estado_pago, notas, correo, id from public.inscripciones where folio = ${cortesia}`, true, (r) => {
  const i = r.rows[0];
  return i.total === 0 && i.estado_pago === 'pagado' && i.notas === 'Cortesía: Trellum' && i.correo === 'rosa@example.com';
});
await espera('…no se asigna dos veces', ORG, asignar(600), false, error('ya-asignado'));
await espera('…ni se suelta con corredor', ORG, liberarRes('600,601'), false, error('ya-asignado'));
await espera('al cancelarla', ORG, `select public.cambiar_estado_pago((select id from public.inscripciones where folio = ${cortesia}), 'cancelado')`, true);
await enTablero('…el 600 sigue reservado', 600, 'confirmado');
await espera('…y se le pone otro corredor', ORG, asignar(600, { nombre: 'Otra Persona' }), true);
await liberar('la tarea automática no toca los reservados', 0);
await enTablero('…el 601 sigue ahí', 601, 'confirmado');
await espera('un visitante no suelta', ANA, liberarRes('601'), false, error('sin-permiso'));
await espera('la organizadora suelta el 601', ORG, liberarRes('601'), true);
await espera('…y Ana ya lo puede apartar', ANA, 'select public.apartar_numero(601)', true);

console.log(fallas ? `\n${fallas} prueba(s) de base de datos fallaron` : '\nBase de datos: todo bien');
process.exit(fallas ? 1 : 0);
