import { useEffect, useMemo, useRef, useState } from 'react';
import { CONFIG } from '../../config';
import { miles } from '../../shared/format';
import { Alerta } from '../../shared/ui/Alerta';
import { Chip } from '../../shared/ui/Chip';
import { cargarTablero, type Tablero } from '../../services/supabase/numeros';
import { Leyenda, RANGOS, Rejilla, type CeldaNumero } from '../registro/Rejilla';
import type { Ocupante } from './reservas';

const APARTADO_MS = CONFIG.apartado.minutos * 60000;
const CADA_MS = 20000;

/** El tablero de los corredores, para el panel: se eligen los libres y, al tocar uno ocupado, dice de quién es. */
export function TableroPanel({ ocupantes, elegidos, alternar }: { ocupantes: Map<number, Ocupante>; elegidos: number[]; alternar: (n: number) => void }) {
  const [tablero, setTablero] = useState<{ filas: Tablero; ahora: number } | null>(null);
  const [falla, setFalla] = useState(false);
  const [rango, setRango] = useState(0);
  const [visto, setVisto] = useState<number | null>(null);
  const rejilla = useRef<HTMLDivElement>(null);

  // Se vuelve a leer cada poco (y al cambiar las reservas), porque mientras tanto la gente se inscribe
  useEffect(() => {
    let vivo = true;
    const leer = () =>
      cargarTablero()
        .then((filas) => {
          if (!vivo) return;
          setTablero({ filas, ahora: Date.now() });
          setFalla(false);
        })
        .catch(() => vivo && setFalla(true));
    void leer();
    const reloj = setInterval(() => void leer(), CADA_MS);
    return () => {
      vivo = false;
      clearInterval(reloj);
    };
  }, [ocupantes]);

  const celdas = useMemo(() => {
    const todas: CeldaNumero[] = [];
    for (let n = CONFIG.numeros.minimo; n <= CONFIG.numeros.maximo; n++) {
      const fila = tablero?.filas.get(n);
      const de = ocupantes.get(n);
      if (de) todas.push({ n, estado: de.reservado ? 'reservado' : 'ocupado', etiqueta: de.texto, titulo: de.texto });
      else if (fila?.estado === 'confirmado' || CONFIG.numeros.reservados.includes(n)) todas.push({ n, estado: 'ocupado', etiqueta: 'ocupado' });
      else if (elegidos.includes(n)) todas.push({ n, estado: 'mio', etiqueta: 'elegido' });
      else if (fila && tablero && tablero.ahora - fila.ms < APARTADO_MS) todas.push({ n, estado: 'proceso', etiqueta: 'alguien lo está apartando' });
      else todas.push({ n, estado: 'libre', etiqueta: 'libre' });
    }
    return todas;
  }, [tablero, ocupantes, elegidos]);

  if (!tablero)
    return falla ? <Alerta>No pudimos cargar el tablero. Revisa tu conexión; se vuelve a intentar solo.</Alerta> : <p className="text-small text-fg-muted">Cargando el tablero…</p>;

  const [a, b] = RANGOS[rango];
  const libres = celdas.filter((c) => c.estado === 'libre').length;
  const actual = celdas.find((c) => c.n === visto);
  const aviso =
    actual && actual.estado !== 'libre' && actual.estado !== 'mio'
      ? `#${actual.n}: ${ocupantes.get(actual.n)?.texto ?? (actual.estado === 'proceso' ? 'alguien lo está apartando en este momento.' : 'ocupado. Pulsa Actualizar para ver de quién es.')}`
      : 'Toca los libres para elegirlos. Toca uno ocupado para ver de quién es.';

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Rango de números">
        {RANGOS.map(([x, y], i) => (
          <Chip key={x} pressed={rango === i} onPress={() => setRango(i)}>
            {x}–{y}
          </Chip>
        ))}
      </div>
      <Leyenda estados={['libre', 'mio', 'reservado', 'ocupado', 'proceso']} nombres={{ mio: 'Elegido', reservado: 'Reservado, sin corredor' }} />
      <Rejilla
        ref={rejilla}
        celdas={celdas.filter((c) => c.n >= a && c.n <= b)}
        rango={rango}
        sePuedeTocar={() => true}
        alTocar={(n) => {
          setVisto(n);
          const c = celdas.find((x) => x.n === n);
          if (c?.estado === 'libre' || c?.estado === 'mio') alternar(n);
        }}
      />
      <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-small">
        <p aria-live="polite" className={actual && aviso.startsWith('#') ? 'font-bold' : 'text-fg-muted'}>
          {aviso}
        </p>
        <p className="text-fg-muted tabular-nums">
          <strong className="text-fg">{miles(libres)}</strong> libres de {miles(celdas.length)}
        </p>
      </div>
      {falla ? <Alerta className="mt-3">No pudimos actualizar el tablero: puede haber números ocupados que aquí todavía salen libres.</Alerta> : null}
    </div>
  );
}
