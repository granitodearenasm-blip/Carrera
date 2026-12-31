import { describe, expect, it } from 'vitest';
import type { InscripcionPanel } from '../../services/supabase/panel';
import { agruparReservas, comoRangos, leerNumeros, ocupantesDe } from './reservas';

describe('leerNumeros', () => {
  it('entiende números sueltos y rangos, sin repetir', () => {
    expect(leerNumeros('1-3, 20 y 30', 1, 700)).toEqual([1, 2, 3, 20, 30]);
    expect(leerNumeros('5 al 7 6', 1, 700)).toEqual([5, 6, 7]);
    expect(leerNumeros('10 - 12;11', 1, 700)).toEqual([10, 11, 12]);
  });
  it('rechaza lo que no se entiende o sale del rango', () => {
    for (const t of ['', 'abc', '0', '699-701', '9-5', '1-2-3', '99999']) expect(leerNumeros(t, 1, 700), t).toBeNull();
  });
});

describe('comoRangos', () => {
  it('es la inversa de leerNumeros', () => {
    expect(comoRangos([20, 3, 1, 2])).toBe('1-3, 20');
    expect(leerNumeros(comoRangos([5, 6, 9]), 1, 700)).toEqual([5, 6, 9]);
    expect(comoRangos([])).toBe('');
  });
});

describe('ocupantesDe', () => {
  it('dice de quién es cada número y cuáles siguen sin corredor', () => {
    const lista = [
      {
        folio: 7,
        estadoPago: 'pagado',
        corredores: [
          { numero: 1, nombre: 'Ana' },
          { numero: 5, nombre: 'Luis' },
        ],
      },
      { folio: 8, estadoPago: 'cancelado', corredores: [{ numero: 2, nombre: 'Beto' }] },
    ] as InscripcionPanel[];
    const m = ocupantesDe(
      [
        { numero: 1, para: 'Trellum' },
        { numero: 2, para: 'Trellum' },
      ],
      lista,
    );
    expect(m.get(1)).toEqual({ texto: 'Ana, folio 7, de Trellum', reservado: false });
    expect(m.get(2)).toEqual({ texto: 'reservado para Trellum, sin corredor', reservado: true });
    expect(m.get(5)?.texto).toBe('Luis, folio 7');
    expect(m.has(3)).toBe(false);
  });
});

describe('agruparReservas', () => {
  const ins = (numero: number, estadoPago: InscripcionPanel['estadoPago']) => ({ folio: 1000 + numero, estadoPago, corredores: [{ numero, nombre: 'Ana' }] }) as InscripcionPanel;
  it('junta por patrocinador y distingue los que ya tienen corredor', () => {
    const g = agruparReservas(
      [
        { numero: 3, para: 'Trellum' },
        { numero: 1, para: 'Atelier' },
        { numero: 2, para: 'trellum' },
      ],
      [ins(2, 'pagado'), ins(3, 'cancelado')],
    );
    expect(g.map((x) => x.para)).toEqual(['Atelier', 'trellum']);
    expect(g[1].numeros.map((n) => [n.numero, n.folio])).toEqual([
      [2, 1002],
      [3, null],
    ]);
    expect(g[1].sinDatos).toEqual([3]);
  });
});
