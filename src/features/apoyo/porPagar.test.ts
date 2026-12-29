import { describe, expect, it } from 'vitest';
import type { PorPagar } from '../../services/supabase/apoyo';
import { buscar, diasRestantes, recordatorio, textoPlazo } from './porPagar';

const p = (extra: Partial<PorPagar> = {}): PorPagar => ({
  folio: 1001,
  nombre: 'José Hernández',
  grupo: null,
  corredores: [{ numero: 128, nombre: 'José Hernández' }],
  telefono: '2221234567',
  total: 350,
  pagarAntesDe: new Date('2027-01-05T12:00:00'),
  aviso: false,
  ...extra,
});

describe('personas que faltan de pagar', () => {
  it('cuenta los días que quedan sin importar la hora', () => {
    expect(diasRestantes(p(), new Date('2027-01-05T23:00:00'))).toBe(0);
    expect(diasRestantes(p(), new Date('2027-01-03T01:00:00'))).toBe(2);
    expect(diasRestantes(p(), new Date('2027-01-06T00:10:00'))).toBe(-1);
  });
  it('dice el plazo con palabras', () => expect([-1, 0, 1, 3].map(textoPlazo)).toEqual(['Plazo vencido', 'Vence hoy', 'Vence mañana', 'Le quedan 3 días']));
  it('busca por nombre sin acentos, número, folio y teléfono', () => {
    const lista = [p(), p({ folio: 1002, nombre: 'Ana', telefono: '2480000000', corredores: [{ numero: 5, nombre: 'Ana' }] })];
    for (const q of ['jose', '#128', '1001', '222123']) expect(buscar(lista, q).map((x) => x.folio)).toEqual([1001]);
    expect(buscar(lista, ' ')).toHaveLength(2);
  });
  it('el recordatorio lleva folio, número, total y link', () => {
    const t = recordatorio(p(), 'https://sitio/mi-inscripcion?folio=1001');
    for (const x of ['José', '#128', '1001', '$350', 'https://sitio/mi-inscripcion?folio=1001']) expect(t).toContain(x);
  });
});
