import { describe, expect, it } from 'vitest';
import { RECORRIDOS } from './rutasMapa';

describe.each([3, 5, 10] as const)('recorrido guiado de %s km', (km) => {
  const puntos = RECORRIDOS[km].paso.split(' ').map((p) => p.split(',').map(Number));

  it('avanza sin saltos: la bolita nunca cruza el mapa de golpe', () => {
    const saltos = puntos.slice(1).map(([x, y], i) => Math.hypot(x - puntos[i][0], y - puntos[i][1]));
    expect(Math.max(...saltos)).toBeLessThan(40);
  });

  it('termina en la meta, donde acaba la línea', () => {
    const fin = RECORRIDOS[km].d
      .match(/L(\d+) (\d+)$/)!
      .slice(1)
      .map(Number);
    expect(puntos.at(-1)).toEqual(fin);
  });
});
