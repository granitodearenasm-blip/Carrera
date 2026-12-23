import { useState } from 'react';
import { Chip } from '../../shared/ui/Chip';
import { AGUA, CALLES, LIENZO, SALIDA, TRAZOS } from './rutasMapa';

type Km = 3 | 5 | 10;

// Cada distancia con su color; la de 10 va abajo y más gruesa para que las tres se vean donde comparten calle
const RUTAS: { km: Km; color: string; ancho: number; nombre: string }[] = [
  { km: 10, color: 'var(--color-accent)', ancho: 13, nombre: '10 km' },
  { km: 5, color: 'var(--color-info)', ancho: 8, nombre: '5 km' },
  { km: 3, color: 'var(--color-accent-soft)', ancho: 4, nombre: '3 km' },
];

// Nombres de calle sobre el mapa: posición, giro y texto
const ETIQUETAS: { x: number; y: number; giro: number; texto: string }[] = [
  { x: 300, y: 108, giro: -4, texto: 'Al Moral' },
  { x: 560, y: 70, giro: 3, texto: 'Reforma Pte.' },
  { x: 470, y: 470, giro: 11.5, texto: 'Periférico Arco Sur' },
];

const CONTORNO = 'var(--color-outline)';

/** Gota de agua sobre un círculo azul, centrada en (x, y). */
function PuntoAgua({ x, y, pasan }: { x: number; y: number; pasan: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <title>Agua: {pasan}</title>
      <circle r="17" fill="var(--color-surface)" stroke={CONTORNO} strokeWidth="4" />
      <path d="M0 -10 C6 -2 8 2 8 5 a8 8 0 0 1 -16 0 C-8 2 -6 -2 0 -10Z" fill="var(--color-info)" />
    </g>
  );
}

/** Mapa de las tres rutas sobre las calles de El Moral, con la salida, la meta y los puntos de agua. */
export function MapaRuta() {
  const [solo, setSolo] = useState<Km | null>(null);
  const visible = (km: Km) => solo === null || solo === km;

  return (
    <figure className="overflow-hidden rounded-xl bg-surface estampa">
      <div className="flex flex-wrap items-center gap-2 border-b-[2px] border-line p-4 sm:px-6" role="group" aria-label="Ver una distancia">
        <Chip pressed={solo === null} onPress={() => setSolo(null)}>
          Todas
        </Chip>
        {[...RUTAS].reverse().map((r) => (
          <Chip key={r.km} pressed={solo === r.km} onPress={() => setSolo(solo === r.km ? null : r.km)}>
            <span aria-hidden="true" className="mr-2 inline-block h-1.5 w-5 rounded-pill border border-outline" style={{ background: r.color }} />
            {r.nombre}
          </Chip>
        ))}
      </div>

      <svg viewBox={`0 0 ${LIENZO.ancho} ${LIENZO.alto}`} role="img" aria-labelledby="mapa-ruta-titulo" className="block h-auto w-full">
        <title id="mapa-ruta-titulo">
          Mapa de las rutas. Las tres salen del Museo Hacienda por Reforma Poniente hacia Al Moral. La de 3 km da la vuelta en Al Moral y regresa por las mismas calles. La de 5 km
          recorre un tramo del Periférico Arco Sur, con dos retornos, y regresa por Al Moral. La de 10 km recorre el Periférico Arco Sur de un extremo a otro y regresa por Al
          Moral.
        </title>
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d={CALLES.rios} stroke="var(--color-info-soft)" strokeWidth="4" />
          <path d={CALLES.menores} stroke="var(--color-line)" strokeWidth="3" />
          <path d={CALLES.medias} stroke="var(--color-line)" strokeWidth="6" />
          <path d={CALLES.mayores} stroke="var(--color-line)" strokeWidth="10" />
          {RUTAS.map((r) => (
            <g key={r.km} className={`transition-opacity duration-(--duration-base) ${visible(r.km) ? '' : 'opacity-15'}`}>
              <path d={TRAZOS[r.km]} stroke={CONTORNO} strokeWidth={r.ancho + 6} />
              <path d={TRAZOS[r.km]} stroke={r.color} strokeWidth={r.ancho} />
            </g>
          ))}
        </g>

        {ETIQUETAS.map((e) => (
          <text
            key={e.texto}
            x={e.x}
            y={e.y}
            transform={`rotate(${e.giro} ${e.x} ${e.y})`}
            textAnchor="middle"
            className="font-display"
            fontSize="26"
            fontWeight="700"
            fill="var(--color-fg-muted)"
            paintOrder="stroke"
            stroke="var(--color-surface)"
            strokeWidth="7"
            strokeLinejoin="round"
          >
            {e.texto}
          </text>
        ))}

        {AGUA.map((a) => (
          <PuntoAgua key={a.pasan} x={a.punto[0]} y={a.punto[1]} pasan={a.pasan} />
        ))}

        {/* Salida y meta: la hacienda */}
        <g transform={`translate(${SALIDA[0]} ${SALIDA[1]})`}>
          <circle r="22" fill="var(--color-accent)" stroke={CONTORNO} strokeWidth="5" />
          <path d="M-6 10 V-12 L9 -6 L-6 0" fill="var(--color-on-accent)" stroke="var(--color-on-accent)" strokeWidth="3" strokeLinejoin="round" />
          {/* En celular el letrero no se alcanza a leer: ahí lo dice la leyenda */}
          <g transform="translate(34 -26)" className="max-sm:hidden">
            <rect width="210" height="58" fill="var(--color-surface)" stroke={CONTORNO} strokeWidth="4" />
            <text x="14" y="25" className="font-display" fontSize="20" fontWeight="900" fill="var(--color-fg)">
              SALIDA Y META
            </text>
            <text x="14" y="47" className="font-display" fontSize="16" fontWeight="600" fill="var(--color-fg-muted)">
              Museo Hacienda Polaxtla
            </text>
          </g>
        </g>
      </svg>

      <figcaption className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t-[2px] border-line p-4 text-small text-fg-muted sm:px-6">
        <span className="flex items-center gap-2 sm:hidden">
          <svg viewBox="-24 -24 48 48" aria-hidden="true" className="size-6">
            <circle r="22" fill="var(--color-accent)" stroke={CONTORNO} strokeWidth="5" />
            <path d="M-6 10 V-12 L9 -6 L-6 0" fill="var(--color-on-accent)" stroke="var(--color-on-accent)" strokeWidth="3" strokeLinejoin="round" />
          </svg>
          Salida y meta: Museo Hacienda Polaxtla
        </span>
        <span className="flex items-center gap-2">
          <svg viewBox="-20 -20 40 40" aria-hidden="true" className="size-6">
            <circle r="17" fill="var(--color-surface)" stroke={CONTORNO} strokeWidth="4" />
            <path d="M0 -10 C6 -2 8 2 8 5 a8 8 0 0 1 -16 0 C-8 2 -6 -2 0 -10Z" fill="var(--color-info)" />
          </svg>
          Punto de agua (también en la meta)
        </span>
        <span className="text-[0.8rem]">Calles: © colaboradores de OpenStreetMap</span>
      </figcaption>
    </figure>
  );
}
