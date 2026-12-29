import type { Miembro } from '../../services/supabase/equipo';
import type { EstadoPago, InscripcionPanel } from '../../services/supabase/panel';

// Cálculos puros del panel (con pruebas en estadisticas.test.ts).

export type Resumen = {
  inscripciones: number;
  corredores: number;
  corredoresPagados: number;
  recaudado: number;
  pendiente: number;
  vencidas: number;
  porRevisar: number;
  porDistancia: Record<string, number>;
  porSexo: Record<string, number>;
  porTalla: Record<string, number>;
};

const contar = (lista: string[]) => lista.reduce<Record<string, number>>((m, k) => ((m[k] = (m[k] ?? 0) + 1), m), {});

/** Totales sin contar las canceladas. `hoy` se pasa para poder probarlo. */
export function resumir(lista: InscripcionPanel[], hoy = new Date()): Resumen {
  const vivas = lista.filter((i) => i.estadoPago !== 'cancelado');
  const corredores = vivas.flatMap((i) => i.corredores);
  return {
    inscripciones: vivas.length,
    corredores: corredores.length,
    corredoresPagados: vivas.filter((i) => i.estadoPago === 'pagado').reduce((s, i) => s + i.corredores.length, 0),
    recaudado: vivas.filter((i) => i.estadoPago === 'pagado').reduce((s, i) => s + i.total, 0),
    pendiente: vivas.filter((i) => i.estadoPago === 'pendiente').reduce((s, i) => s + i.total, 0),
    vencidas: vivas.filter((i) => vencida(i, hoy)).length,
    porRevisar: vivas.filter(porRevisar).length,
    porDistancia: contar(corredores.map((c) => c.categoria)),
    porSexo: contar(corredores.map((c) => c.sexo)),
    porTalla: contar(corredores.map((c) => c.talla)),
  };
}

/**
 * 'revisar': pendientes cuyo corredor ya avisó que pagó (hay que buscar el pago en el banco o la caja).
 * 'vencida': pendientes que pasaron su fecha sin avisar. `vendedor`: id de quien vendió, SIN_CODIGO o '' (todos).
 */
export type Filtros = { texto: string; estado: EstadoPago | 'revisar' | 'vencida' | 'todas'; distancia: string; vendedor: string };
export const SIN_CODIGO = 'sin-codigo';
export const SIN_FILTROS: Filtros = { texto: '', estado: 'todas', distancia: '', vendedor: '' };

export const porRevisar = (i: InscripcionPanel) => i.estadoPago === 'pendiente' && i.reporte !== null;

/** Pasó su fecha límite sin pagar ni avisar (el último día todavía cuenta como a tiempo). */
export function vencida(i: InscripcionPanel, hoy = new Date()) {
  return i.estadoPago === 'pendiente' && i.reporte === null && i.pagarAntesDe < new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
}

function cumpleEstado(i: InscripcionPanel, estado: Filtros['estado']) {
  if (estado === 'todas') return true;
  if (estado === 'revisar') return porRevisar(i);
  if (estado === 'vencida') return vencida(i);
  return i.estadoPago === estado;
}

const normalizar = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');

/** Busca por folio, número, nombre, grupo, correo, teléfono o referencia de pago; sin importar acentos ni mayúsculas. */
export function filtrar(lista: InscripcionPanel[], f: Filtros): InscripcionPanel[] {
  const q = normalizar(f.texto.trim());
  return lista.filter((i) => {
    if (!cumpleEstado(i, f.estado)) return false;
    if (f.vendedor && (i.equipoId ?? SIN_CODIGO) !== f.vendedor) return false;
    if (f.distancia && !i.corredores.some((c) => c.categoria === f.distancia)) return false;
    if (!q) return true;
    const campos = [
      String(i.folio),
      i.reporte?.referencia ?? '',
      i.grupo ?? '',
      i.responsable ?? '',
      i.correo,
      i.telefono,
      ...i.corredores.flatMap((c) => [String(c.numero), c.nombre]),
    ];
    return campos.some((c) => normalizar(c).includes(q));
  });
}

/** Una fila por corredor, para Excel o Google Sheets. */
export function comoCsv(lista: InscripcionPanel[], equipo: Miembro[] = []): string {
  const vendedores = new Map(equipo.map((m) => [m.id, m]));
  const encabezado = [
    'Folio',
    'Fecha',
    'Estado de pago',
    'Pagar antes de',
    'Tipo',
    'Grupo',
    'Responsable',
    'Correo',
    'Teléfono',
    'Número',
    'Nombre',
    'Edad',
    'Rama',
    'Distancia',
    'Talla',
    'Emergencia',
    'Tel. emergencia',
    'Total inscripción',
    'Pago avisado',
    'Método avisado',
    'Referencia avisada',
    'Notas',
    'Vendió',
    'Código',
  ];
  const celda = (v: string | number) => {
    const s = String(v ?? '');
    return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const filas = lista.flatMap((i) =>
    i.corredores.map((c) =>
      [
        i.folio,
        i.creado.toISOString().slice(0, 16).replace('T', ' '),
        i.estadoPago,
        i.pagarAntesDe.toISOString().slice(0, 10),
        i.tipo,
        i.grupo ?? '',
        i.responsable ?? '',
        i.correo,
        i.telefono,
        c.numero,
        c.nombre,
        c.edad,
        c.sexo,
        c.categoria,
        c.talla,
        c.emergenciaNombre,
        c.emergenciaTelefono,
        i.total,
        i.reporte ? i.reporte.cuando.toISOString().slice(0, 16).replace('T', ' ') : '',
        i.reporte?.metodo ?? '',
        i.reporte?.referencia ?? '',
        i.notas,
        vendedores.get(i.equipoId ?? '')?.nombre ?? '',
        vendedores.get(i.equipoId ?? '')?.codigo.toUpperCase() ?? '',
      ]
        .map(celda)
        .join(','),
    ),
  );
  // BOM para que Excel abra bien los acentos
  return '﻿' + [encabezado.join(','), ...filas].join('\r\n');
}
