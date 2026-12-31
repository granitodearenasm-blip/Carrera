import { useState, type KeyboardEvent, type RefObject } from 'react';
import { Check } from 'lucide-react';
import { CONFIG } from '../../config';

const { minimo: MIN, maximo: MAX } = CONFIG.numeros;
/** Los números de cien en cien, para no mostrarlos todos de golpe. */
export const RANGOS: [number, number][] = [];
for (let s = MIN; s <= MAX; s += 100) RANGOS.push([s, Math.min(s + 99, MAX)]);
export const rangoDe = (n: number) => Math.floor((n - MIN) / 100);

export type EstadoNumero = 'libre' | 'mio' | 'proceso' | 'ocupado' | 'reservado';
export type CeldaNumero = { n: number; estado: EstadoNumero; etiqueta: string; titulo?: string };

const CLASE: Record<EstadoNumero, string> = {
  libre: 'border-[1.5px] border-line bg-surface text-fg hover:border-outline hover:bg-sand active:scale-95',
  mio: 'border-[2.5px] border-on-accent bg-accent text-on-accent shadow-sm',
  proceso: 'border-[1.5px] border-line-strong bg-surface rayado text-fg-muted',
  ocupado: 'bg-transparent text-fg-muted/60 line-through',
  reservado: 'border-[1.5px] border-info bg-info-soft text-info',
};

/** La cuadrícula de números, la misma para el corredor y para el panel. Las flechas, Inicio y Fin mueven el foco (un solo punto de tabulación). */
export function Rejilla({
  ref,
  celdas,
  rango,
  alTocar,
  sePuedeTocar = (c) => c.estado === 'libre' || c.estado === 'mio',
}: {
  ref: RefObject<HTMLDivElement | null>;
  celdas: CeldaNumero[];
  rango: number;
  alTocar: (n: number) => void;
  sePuedeTocar?: (c: CeldaNumero) => boolean;
}) {
  const [foco, setFoco] = useState<number | null>(null);
  const [a, b] = RANGOS[rango];
  const activo = foco !== null && celdas.some((c) => c.n === foco) ? foco : (celdas.find((c) => c.estado === 'libre' || c.estado === 'mio')?.n ?? celdas[0]?.n);

  const teclas = (e: KeyboardEvent<HTMLDivElement>) => {
    const botones = [...e.currentTarget.querySelectorAll<HTMLButtonElement>('button[data-n]')];
    const i = botones.findIndex((x) => x === document.activeElement);
    if (i === -1) return;
    const columnas = botones.filter((x) => x.offsetTop === botones[0].offsetTop).length || 1;
    const mover = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: columnas, ArrowUp: -columnas, Home: -i, End: botones.length - 1 - i }[e.key];
    if (mover === undefined) return;
    e.preventDefault();
    const destino = botones[Math.max(0, Math.min(botones.length - 1, i + mover))];
    setFoco(Number(destino.dataset.n));
    destino.focus();
  };

  return (
    <div
      ref={ref}
      role="group"
      aria-label={`Números del ${a} al ${b}. Usa las flechas para moverte.`}
      onKeyDown={teclas}
      className="mt-3 grid max-h-[28rem] [scrollbar-width:thin] grid-cols-5 gap-1.5 overflow-y-auto rounded-lg bg-sunken p-2 sm:grid-cols-10"
    >
      {celdas.map((c) => {
        const { n, estado, etiqueta, titulo } = c;
        const activa = sePuedeTocar(c);
        return (
          <button
            key={n}
            data-n={n}
            type="button"
            tabIndex={n === activo ? 0 : -1}
            aria-disabled={!activa || undefined}
            onClick={() => activa && alTocar(n)}
            onFocus={() => setFoco(n)}
            aria-pressed={estado === 'mio'}
            aria-label={`${n}, ${etiqueta}`}
            title={titulo}
            className={`relative h-11 rounded-sm font-display text-[0.95rem] font-semibold tabular-nums transition-[background-color,transform] duration-(--duration-fast) ${activa ? 'cursor-pointer' : 'cursor-not-allowed'} ${CLASE[estado]}`}
          >
            {n}
            {estado === 'mio' ? <Check size={11} strokeWidth={4} aria-hidden="true" className="absolute top-0.5 right-0.5" /> : null}
          </button>
        );
      })}
      {!celdas.length ? <p className="col-span-full py-8 text-center text-fg-muted">No quedan números libres en este rango. Prueba otro.</p> : null}
    </div>
  );
}

const MUESTRA = 'inline-block h-5 w-7 rounded-[5px]';
const NOMBRE: Record<EstadoNumero, string> = { libre: 'Libre', mio: 'Tuyo', proceso: 'Alguien lo está apartando', reservado: 'Reservado', ocupado: 'Ocupado' };

export function Leyenda({ estados, nombres = {} }: { estados: EstadoNumero[]; nombres?: Partial<Record<EstadoNumero, string>> }) {
  const muestra = {
    libre: <i aria-hidden="true" className={`${MUESTRA} border-[1.5px] border-line bg-surface`} />,
    mio: <i aria-hidden="true" className={`${MUESTRA} border-[2.5px] border-on-accent bg-accent`} />,
    proceso: <i aria-hidden="true" className={`${MUESTRA} border-[1.5px] border-line-strong rayado`} />,
    reservado: <i aria-hidden="true" className={`${MUESTRA} border-[1.5px] border-info bg-info-soft`} />,
    ocupado: (
      <span aria-hidden="true" className="font-semibold line-through">
        12
      </span>
    ),
  };
  return (
    <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-small text-fg-muted" aria-label="Qué significa cada número">
      {estados.map((e) => (
        <li key={e} className="flex items-center gap-2">
          {muestra[e]}
          {nombres[e] ?? NOMBRE[e]}
        </li>
      ))}
    </ul>
  );
}
