import { useMemo, useRef, useState } from 'react';
import { Dices, RotateCw, Search, X } from 'lucide-react';
import { CONFIG } from '../../config';
import { miles } from '../../shared/format';
import { Button } from '../../shared/ui/Button';
import { Chip } from '../../shared/ui/Chip';
import { Spinner } from '../../shared/ui/Spinner';
import { Leyenda, RANGOS, rangoDe, Rejilla, type CeldaNumero } from './Rejilla';
import { alAzar, alternarNumero, asignarConsecutivos, enProceso, estaOcupado, reintentarConexion, useRegistro } from './store';

const { minimo: MIN, maximo: MAX } = CONFIG.numeros;
const EN_PROCESO = `Alguien lo está apartando. Se libera si no termina su registro en ${CONFIG.apartado.minutos} minutos.`;

/** Paso 2: tablero de números con disponibilidad en tiempo real. */
export function Tablero() {
  const s = useRegistro();
  const [rango, setRango] = useState(0);
  const [soloLibres, setSoloLibres] = useState(false);
  const [buscar, setBuscar] = useState('');
  const [desde, setDesde] = useState('');
  const grid = useRef<HTMLDivElement>(null);
  const grupo = s.cantidad > 1;

  // s.version cambia cada vez que el tablero debe volver a dibujarse (tiempo real, apartados que vencen…)
  const { celdas, libres } = useMemo(() => {
    let libres = 0;
    const celdas: CeldaNumero[] = [];
    for (let n = MIN; n <= MAX; n++) {
      const ocupado = estaOcupado(n);
      const mio = !ocupado && s.seleccion.includes(n);
      const proceso = !ocupado && !mio && enProceso(n);
      if (!ocupado && !proceso) libres++;
      if (ocupado) celdas.push({ n, estado: 'ocupado', etiqueta: 'ocupado' });
      else if (mio) celdas.push({ n, estado: 'mio', etiqueta: 'apartado para ti' });
      else if (proceso) celdas.push({ n, estado: 'proceso', etiqueta: 'alguien lo está apartando', titulo: EN_PROCESO });
      else celdas.push({ n, estado: 'libre', etiqueta: 'libre' });
    }
    return { celdas, libres };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- version es la señal de repintado
  }, [s.version, s.seleccion]);

  const [a, b] = RANGOS[rango];
  const visibles = celdas.filter((c) => c.n >= a && c.n <= b && (!soloLibres || c.estado === 'libre' || c.estado === 'mio'));
  const faltan = s.seleccion.filter((n) => n === null).length;

  const irANumero = () => {
    const n = parseInt(buscar, 10);
    if (isNaN(n) || n < MIN || n > MAX) return;
    setRango(rangoDe(n));
    setSoloLibres(false);
    requestAnimationFrame(() => grid.current?.querySelector<HTMLButtonElement>(`[data-n="${n}"]`)?.focus());
  };

  return (
    <div>
      <Estado />

      {/* Números elegidos: un lugar por corredor */}
      <div className="mt-5 rounded-lg bg-sunken p-4">
        <p className={`font-semibold ${faltan ? 'text-fg' : 'text-success'}`} aria-live="polite">
          {faltan
            ? grupo
              ? `Llevas ${s.cantidad - faltan} de ${s.cantidad}. Toca un número libre.`
              : 'Toca un número libre en el tablero.'
            : grupo
              ? `Listo: tus ${s.cantidad} números están apartados.`
              : 'Listo: tu número está apartado.'}
        </p>
        <ul className="mt-3 flex flex-wrap gap-2">
          {s.seleccion.map((n, i) => (
            <li
              key={i}
              className={`inline-flex min-h-11 items-center gap-1.5 rounded-md pr-1 pl-3 font-display font-semibold tabular-nums ${n === null ? 'border-[2px] border-dashed border-line-strong text-fg-muted' : 'bg-accent text-on-accent estampa-sm'}`}
            >
              {grupo ? <span className="text-[0.8rem] font-bold opacity-75">C{i + 1}</span> : null}#{n ?? '—'}
              {n !== null ? (
                <button
                  type="button"
                  onClick={() => alternarNumero(n)}
                  aria-label={`Quitar el número ${n}`}
                  className="flex size-9 cursor-pointer items-center justify-center rounded-pill hover:bg-on-accent/10"
                >
                  <X size={16} aria-hidden="true" strokeWidth={2.6} />
                </button>
              ) : (
                <span className="w-2" />
              )}
            </li>
          ))}
        </ul>
      </div>

      {/* Herramientas */}
      <div className="mt-6 flex flex-wrap items-end gap-3">
        <Button label="Sortear" icon={Dices} variant="secondary" size="sm" onPress={alAzar} />
        <form
          className="flex items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            irANumero();
          }}
        >
          <label className="flex flex-col gap-1 text-label">
            Ir al número
            <input
              type="text"
              inputMode="numeric"
              autoComplete="off"
              value={buscar}
              onChange={(e) => setBuscar(e.target.value.replace(/\D/g, '').slice(0, 3))}
              placeholder="128…"
              className="h-10 w-24 rounded-md border-[2px] border-line-strong bg-surface px-3 tabular-nums outline-none focus:border-link"
            />
          </label>
          <Button label="Ver" icon={Search} variant="quiet" size="sm" type="submit" />
        </form>
        {grupo ? (
          <form
            className="flex items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              asignarConsecutivos(desde);
            }}
          >
            <label className="flex flex-col gap-1 text-label">
              Seguidos desde el
              <input
                type="text"
                inputMode="numeric"
                autoComplete="off"
                value={desde}
                onChange={(e) => setDesde(e.target.value.replace(/\D/g, '').slice(0, 3))}
                placeholder="100…"
                className="h-10 w-24 rounded-md border-[2px] border-line-strong bg-surface px-3 tabular-nums outline-none focus:border-link"
              />
            </label>
            <Button label="Apartar seguidos" variant="quiet" size="sm" type="submit" />
          </form>
        ) : null}
        <p className="ml-auto text-small text-fg-muted tabular-nums" aria-live="polite">
          <strong className="text-fg">{miles(libres)}</strong> libres de {miles(MAX - MIN + 1)}
        </p>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2" role="group" aria-label="Rango de números">
        {RANGOS.map(([x, y], i) => (
          <Chip key={x} pressed={rango === i} onPress={() => setRango(i)}>
            {x}–{y}
          </Chip>
        ))}
        <label className="ml-auto flex min-h-11 cursor-pointer items-center gap-2 text-small font-semibold">
          <input type="checkbox" checked={soloLibres} onChange={(e) => setSoloLibres(e.target.checked)} className="size-5 cursor-pointer accent-[var(--color-outline)]" />
          Solo libres
        </label>
      </div>

      <Leyenda estados={['libre', 'mio', 'proceso', 'ocupado']} />
      <Rejilla ref={grid} celdas={visibles} rango={rango} alTocar={alternarNumero} />
    </div>
  );
}

function Estado() {
  const { conexion } = useRegistro();
  const color = { cargando: 'bg-accent', demo: 'bg-info', ok: 'bg-success', error: 'bg-danger' }[conexion.tipo];
  return (
    <div className="flex flex-wrap items-start gap-2.5 text-small text-fg-muted" aria-live="polite">
      {conexion.tipo === 'cargando' ? <Spinner size={16} className="mt-0.5" /> : <span aria-hidden="true" className={`mt-1.5 size-2.5 shrink-0 rounded-full ${color}`} />}
      <span className="flex-1">{conexion.texto}</span>
      {conexion.tipo === 'error' ? <Button label="Reintentar" icon={RotateCw} variant="link" size="sm" onPress={reintentarConexion} /> : null}
    </div>
  );
}
