import { describe, expect, it } from 'vitest';
import type { Patrocinador } from '../../config';
import { agruparPatrocinadores, patrocinadoresEnOrden } from './nivelesPatrocinio';

const p = (nombre: string, nivel: Patrocinador['nivel']): Patrocinador => ({ nombre, nivel, logo: `${nombre}.svg` });
const lugares = { platino: 2, oro: 3, plata: 4, bronce: 6 };

describe('patrocinadores', () => {
  const lista = [p('Panadería', 'bronce'), p('Trellum', 'platino'), p('Ferretería', 'oro'), p('Café', 'oro')];

  it('agrupa por nivel en orden y resta los lugares ocupados', () => {
    const g = agruparPatrocinadores(lista, lugares);
    expect(g.map((x) => x.id)).toEqual(['platino', 'oro', 'plata', 'bronce']);
    expect(g.map((x) => x.libres)).toEqual([1, 1, 4, 5]);
    expect(g[1].patrocinadores.map((x) => x.nombre)).toEqual(['Ferretería', 'Café']);
  });

  it('nunca da lugares libres negativos', () => {
    const g = agruparPatrocinadores([p('A', 'platino'), p('B', 'platino'), p('C', 'platino')], lugares);
    expect(g[0].libres).toBe(0);
  });

  it('un plan especial se muestra en su nivel sin quitarle lugar', () => {
    const g = agruparPatrocinadores([...lista, { ...p('Especial', 'plata'), fueraDeCupo: true }], lugares);
    expect(g[2].patrocinadores.map((x) => x.nombre)).toEqual(['Especial']);
    expect(g[2].libres).toBe(4);
  });

  it('ordena la tira del nivel más alto al más bajo', () => {
    expect(patrocinadoresEnOrden(lista).map((x) => x.nombre)).toEqual(['Trellum', 'Ferretería', 'Café', 'Panadería']);
  });
});
