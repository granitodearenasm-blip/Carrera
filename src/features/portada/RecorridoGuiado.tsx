import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react';
import { Button } from '../../shared/ui/Button';
import { IconButton } from '../../shared/ui/IconButton';
import type { RecorridoGuiado } from './useRecorridoGuiado';

const kmTexto = (k: number) => k.toFixed(2).replace(/0$/, '');

/**
 * Dentro del SVG del mapa: lo ya recorrido, resaltado sobre la línea, y la bolita con el taegeuk
 * (el círculo rojo y azul de la bandera de Corea) en el punto donde va.
 */
export function MarcaCorredor({ guia, color }: { guia: RecorridoGuiado; color: string }) {
  const [x, y] = guia.punto;
  return (
    <g pointerEvents="none">
      <polyline points={guia.hecho} fill="none" stroke={color} strokeWidth="7" strokeOpacity="0.45" strokeLinecap="round" strokeLinejoin="round" />
      <g transform={`translate(${x} ${y})`}>
        {/* En celular el mapa se encoge a un tercio: ahí la bolita va al doble para que se vea */}
        <g className="origin-center [transform-box:fill-box] max-sm:scale-200">
          <circle r="17" fill="var(--color-surface)" stroke="var(--color-outline)" strokeWidth="3.5" />
          <g transform="rotate(33.7)">
            <path d="M-11 0A11 11 0 0 1 11 0A5.5 5.5 0 0 1 0 0A5.5 5.5 0 0 0 -11 0Z" fill="var(--color-accent)" />
            <path d="M-11 0A5.5 5.5 0 0 0 0 0A5.5 5.5 0 0 1 11 0A11 11 0 0 1 -11 0Z" fill="var(--color-info)" />
          </g>
        </g>
      </g>
    </g>
  );
}

/** Debajo del mapa: play/pausa, saltar entre indicaciones, barra para arrastrar y la indicación del tramo. */
export function ControlesRecorrido({ guia, nombre }: { guia: RecorridoGuiado; nombre: string }) {
  const alFinal = guia.avance >= guia.total;
  return (
    <div className="border-t-[2px] border-line p-4 sm:px-6">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-3">
        <Button
          label={guia.corriendo ? 'Pausa' : alFinal ? 'Otra vez' : guia.avance > 0 ? 'Seguir' : `Recorrer ${nombre}`}
          icon={guia.corriendo ? Pause : alFinal ? RotateCcw : Play}
          variant="secondary"
          size="sm"
          onPress={guia.alternar}
        />
        <div className="flex items-center gap-1">
          <IconButton icon={ChevronLeft} label="Indicación anterior" variant="secondary" size="sm" disabled={!guia.irAnterior} onPress={guia.irAnterior} />
          <IconButton icon={ChevronRight} label="Siguiente indicación" variant="secondary" size="sm" disabled={!guia.irSiguiente} onPress={guia.irSiguiente} />
        </div>
        <label className="flex min-w-48 flex-1 items-center gap-3 text-small">
          <span className="sr-only">Avance sobre la ruta</span>
          <input
            type="range"
            min={0}
            max={guia.total}
            step={0.01}
            value={guia.avance}
            aria-valuetext={`km ${kmTexto(guia.avance)} de ${kmTexto(guia.total)}`}
            onChange={(e) => guia.ir(Number(e.target.value))}
            className="h-11 flex-1 cursor-pointer accent-accent"
          />
          <span className="w-24 shrink-0 text-right font-display font-semibold tabular-nums" aria-hidden="true">
            km {kmTexto(guia.avance)}
          </span>
        </label>
      </div>
      {guia.actual && (
        // Mientras corre no se anuncia cada cambio: solo cuando la persona salta o pausa
        <p className="mt-3 min-h-12 text-small" aria-live={guia.corriendo ? 'off' : 'polite'}>
          <span className="mr-2 inline-block rounded-pill bg-sunken px-2.5 py-0.5 font-display font-semibold tabular-nums">
            {guia.paso}/{guia.pasos} · km {kmTexto(guia.actual.km)}
          </span>
          {guia.actual.texto}
        </p>
      )}
    </div>
  );
}
