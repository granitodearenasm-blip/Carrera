import { useEffect, useMemo, useState } from 'react';
import { MEDIDAS, PASO_KM, RECORRIDOS } from './rutasMapa';

export type Km = 3 | 5 | 10;

/** Segundos que tarda la bolita en recorrer una distancia: lo bastante para seguirla, sin que se haga largo. */
const segundosDe = (km: Km) => 6 + km * 1.5;

/** Margen (km) para decir que la bolita "está" en una indicación. */
const JUNTO = 0.02;

/**
 * Recorrido guiado de una distancia: una bolita avanza sobre la línea (play/pausa, arrastrando la barra o
 * saltando de indicación en indicación) y se dice qué indicación del croquis toca en ese tramo.
 */
export function useRecorridoGuiado(km: Km | null) {
  const [avance, setAvance] = useState(0);
  const [corriendo, setCorriendo] = useState(false);
  // Al cambiar de distancia se empieza desde la salida
  const [de, setDe] = useState(km);
  if (de !== km) {
    setDe(km);
    setAvance(0);
    setCorriendo(false);
  }

  const total = km ? MEDIDAS[km] : 0;
  const puntos = useMemo(() => (km ? RECORRIDOS[km].paso.split(' ').map((p) => p.split(',').map(Number) as [number, number]) : []), [km]);
  const hitos = km ? RECORRIDOS[km].hitos : [];

  if (corriendo && avance >= total) setCorriendo(false);

  useEffect(() => {
    if (!corriendo || !km) return;
    const porMs = total / (segundosDe(km) * 1000);
    let previo = performance.now();
    let id = requestAnimationFrame(function cuadro(ahora) {
      const dt = ahora - previo;
      previo = ahora;
      setAvance((a) => Math.min(total, a + dt * porMs));
      id = requestAnimationFrame(cuadro);
    });
    return () => cancelAnimationFrame(id);
  }, [corriendo, km, total]);

  // Punto j del paso está en el km j·PASO, salvo el último, que cae justo en la meta
  const kmDe = (j: number) => Math.min(j * PASO_KM, total);
  const j = Math.max(0, Math.min(puntos.length - 2, Math.floor(avance / PASO_KM)));
  const t = puntos.length > 1 ? Math.min(1, (avance - kmDe(j)) / (kmDe(j + 1) - kmDe(j) || 1)) : 0;
  const [a, b] = [puntos[j] ?? [0, 0], puntos[j + 1] ?? puntos[j] ?? [0, 0]];
  const punto: [number, number] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const hecho = [...puntos.slice(0, j + 1), punto].map((p) => p.join(',')).join(' ');

  const actual = hitos.findLast((h) => h.km <= avance + JUNTO) ?? hitos[0];
  const anterior = hitos.findLast((h) => h.km < avance - JUNTO);
  const siguiente = hitos.find((h) => h.km > avance + JUNTO);

  const ir = (k: number) => {
    setCorriendo(false);
    setAvance(Math.max(0, Math.min(total, k)));
  };

  return {
    avance,
    total,
    corriendo,
    punto,
    hecho,
    actual,
    /** Número de la indicación actual (desde 1) y cuántas hay */
    paso: actual ? hitos.indexOf(actual) + 1 : 0,
    pasos: hitos.length,
    alternar: () => {
      if (!corriendo && avance >= total) setAvance(0);
      setCorriendo(!corriendo);
    },
    ir,
    irAnterior: anterior ? () => ir(anterior.km) : undefined,
    irSiguiente: siguiente ? () => ir(siguiente.km) : undefined,
  };
}

export type RecorridoGuiado = ReturnType<typeof useRecorridoGuiado>;
