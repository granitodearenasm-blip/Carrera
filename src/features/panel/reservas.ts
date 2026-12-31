import type { CorredorPanel, InscripcionPanel } from '../../services/supabase/panel';
import type { Reserva } from '../../services/supabase/reservas';

// Cálculos de la sección Reservados (con pruebas en reservas.test.ts).

/** «1-5, 20 y 30» → [1, 2, 3, 4, 5, 20, 30]. null si algo no se entiende o sale del rango. */
export function leerNumeros(texto: string, minimo: number, maximo: number): number[] | null {
  const partes = texto
    .replace(/\s*(?:-|–|\ba\b|\bal\b)\s*/gi, '-')
    .split(/[\s,;y]+/i)
    .filter(Boolean);
  const nums = new Set<number>();
  for (const p of partes) {
    const m = /^(\d{1,5})(?:-(\d{1,5}))?$/.exec(p);
    if (!m) return null;
    const [desde, hasta] = [Number(m[1]), Number(m[2] ?? m[1])];
    if (desde > hasta || desde < minimo || hasta > maximo) return null;
    for (let n = desde; n <= hasta; n++) nums.add(n);
  }
  return nums.size ? [...nums].sort((a, b) => a - b) : null;
}

export type NumeroReservado = { numero: number; corredor: CorredorPanel | null; folio: number | null };
export type GrupoReservas = { para: string; numeros: NumeroReservado[]; sinDatos: number[] };

/** Los reservados por patrocinador o alianza, con su corredor si ya lo tienen. */
export function agruparReservas(reservas: Reserva[], lista: InscripcionPanel[]): GrupoReservas[] {
  const corredores = new Map(lista.filter((i) => i.estadoPago !== 'cancelado').flatMap((i) => i.corredores.map((c) => [c.numero, { corredor: c, folio: i.folio }] as const)));
  const grupos = new Map<string, GrupoReservas>();
  for (const r of [...reservas].sort((a, b) => a.numero - b.numero)) {
    const clave = r.para.toLowerCase();
    const g = grupos.get(clave) ?? { para: r.para, numeros: [], sinDatos: [] };
    const c = corredores.get(r.numero);
    g.numeros.push({ numero: r.numero, corredor: c?.corredor ?? null, folio: c?.folio ?? null });
    if (!c) g.sinDatos.push(r.numero);
    grupos.set(clave, g);
  }
  return [...grupos.values()].sort((a, b) => a.para.localeCompare(b.para, 'es'));
}

/** [1, 2, 3, 20] → «1-3, 20»: lo que se escribe en el campo al elegir en el tablero. */
export function comoRangos(nums: number[]): string {
  const partes: [number, number][] = [];
  for (const n of [...nums].sort((a, b) => a - b)) {
    const ultima = partes.at(-1);
    if (ultima && ultima[1] === n - 1) ultima[1] = n;
    else partes.push([n, n]);
  }
  return partes.map(([a, b]) => (a === b ? `${a}` : `${a}-${b}`)).join(', ');
}

export type Ocupante = { texto: string; reservado: boolean };

/** De quién es cada número ocupado: su corredor, o el patrocinador si está reservado y sin corredor. */
export function ocupantesDe(reservas: Reserva[], lista: InscripcionPanel[]): Map<number, Ocupante> {
  const m = new Map<number, Ocupante>(reservas.map((r) => [r.numero, { texto: `reservado para ${r.para}, sin corredor`, reservado: true }]));
  const para = new Map(reservas.map((r) => [r.numero, r.para]));
  for (const i of lista) {
    if (i.estadoPago === 'cancelado') continue;
    for (const c of i.corredores) m.set(c.numero, { texto: `${c.nombre}, folio ${i.folio}${para.has(c.numero) ? `, de ${para.get(c.numero)}` : ''}`, reservado: false });
  }
  return m;
}
