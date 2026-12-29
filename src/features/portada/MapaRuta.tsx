import { useState } from 'react';
import { Chip } from '../../shared/ui/Chip';
import { ControlesRecorrido, MarcaCorredor } from './RecorridoGuiado';
import { AGUA, CALLES, ETIQUETAS, LIENZO, RECORRIDOS, RETORNOS, SALIDA, TRAZOS, VIAS } from './rutasMapa';
import { useRecorridoGuiado, type Km } from './useRecorridoGuiado';

// Cada distancia con su color; la de 10 va abajo y más gruesa para que las tres se vean donde comparten calle
const RUTAS: { km: Km; color: string; ancho: number; nombre: string }[] = [
  { km: 10, color: 'var(--color-accent)', ancho: 13, nombre: '10 km' },
  { km: 5, color: 'var(--color-info)', ancho: 8, nombre: '5 km' },
  { km: 3, color: 'var(--color-accent-soft)', ancho: 4, nombre: '3 km' },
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

/** Retorno: círculo del color de su distancia con una R. */
function Retorno({ x, y, color, tinta, texto }: { x: number; y: number; color: string; tinta: string; texto: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <title>{texto}</title>
      <circle r="14" fill={color} stroke={CONTORNO} strokeWidth="4" />
      <text textAnchor="middle" dominantBaseline="central" className="font-display" fontSize="15" fontWeight="900" fill={tinta}>
        R
      </text>
    </g>
  );
}

/**
 * Una sola distancia: Obregón y el cuerpo norte del Periférico dibujados anchos, con sus carriles, y la ruta
 * como línea delgada en su carril (al oriente por el pegado a Obregón, al poniente por el del lado del camellón).
 */
function Recorrido({ km, color }: { km: Km; color: string }) {
  const r = RECORRIDOS[km];
  const w = VIAS.carril;
  return (
    <>
      <g strokeLinecap="butt">
        <path d={VIAS.obregon} stroke="var(--color-surface)" strokeWidth={w * 2.2 + 4} />
        <path d={VIAS.periferico} stroke="var(--color-surface)" strokeWidth={w * 2.2 + 4} />
        <path d={VIAS.obregon} stroke="var(--color-fg-muted)" strokeOpacity="0.5" strokeWidth={w * 2.2} />
        <path d={VIAS.periferico} stroke="var(--color-fg-muted)" strokeOpacity="0.5" strokeWidth={w * 2.2} />
        <path d={VIAS.obregon + VIAS.rayas} stroke="var(--color-surface)" strokeWidth="1.2" strokeDasharray="5 5" />
      </g>
      <path d={r.d} stroke="var(--color-surface)" strokeWidth="5.5" />
      <path d={r.d} stroke={color} strokeWidth="3.5" />
      {r.flechas.map(([x, y, giro]) => (
        <path key={`${x} ${y}`} transform={`translate(${x} ${y}) rotate(${giro})`} d="M-4 -4.5L4.5 0L-4 4.5Z" fill={color} stroke={CONTORNO} strokeWidth="1.2" />
      ))}
    </>
  );
}

/** Mapa de las tres rutas sobre las calles de El Moral, con la salida, la meta, los retornos y los puntos de agua. */
export function MapaRuta() {
  const [solo, setSolo] = useState<Km | null>(null);
  const guia = useRecorridoGuiado(solo);
  const visible = (km: Km) => solo === null || solo === km;
  const colorDe = (km: Km) => RUTAS.find((x) => x.km === km)?.color ?? CONTORNO;
  // Con una distancia elegida, cada R va junto a su vuelta en U; con todas, sobre la calle
  const retornos = RETORNOS.filter((r) => visible(r.km)).map((r, i) => ({ ...r, punto: solo ? (RECORRIDOS[solo].retornos[i] ?? r.punto) : r.punto }));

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
          Mapa de las rutas. Las tres salen del Museo Hacienda por Adolfo López Mateos y bajan por Álvaro Obregón Sur hasta el Periférico Arco Sur (libramiento), donde usan el
          cuerpo norte. La de 3 km da la vuelta a la altura de La Rosa y la de 5 km cerca de Al Moral; las dos regresan por el mismo camino. La de 10 km va hasta la carretera a San
          Salvador El Verde, regresa hasta la carretera México–Puebla, vuelve hasta el retorno del camellón y regresa por Obregón a la meta.
        </title>
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d={CALLES.rios} stroke="var(--color-info-soft)" strokeWidth="4" />
          <path d={CALLES.menores} stroke="var(--color-line)" strokeWidth="3" />
          <path d={CALLES.medias} stroke="var(--color-line)" strokeWidth="6" />
          <path d={CALLES.mayores} stroke="var(--color-line)" strokeWidth="10" />
          {solo === null ? (
            RUTAS.map((r) => (
              <g key={r.km}>
                <path d={TRAZOS[r.km]} stroke={CONTORNO} strokeWidth={r.ancho + 6} />
                <path d={TRAZOS[r.km]} stroke={r.color} strokeWidth={r.ancho} />
              </g>
            ))
          ) : (
            <Recorrido km={solo} color={colorDe(solo)} />
          )}
        </g>

        {ETIQUETAS.map((e) => (
          <text
            key={`${e.texto} ${e.x}`}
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

        {retornos.map((r) => (
          <Retorno
            key={r.texto}
            x={r.punto[0]}
            y={r.punto[1]}
            color={colorDe(r.km)}
            // Sobre el color claro del 3 km la R va oscura para que se lea
            tinta={r.km === 3 ? 'var(--color-fg)' : 'var(--color-surface)'}
            texto={r.texto}
          />
        ))}

        {(solo === null ? AGUA : RECORRIDOS[solo].agua).map((a) => (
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

        {solo !== null && <MarcaCorredor guia={guia} color={colorDe(solo)} />}
      </svg>

      {solo !== null && <ControlesRecorrido guia={guia} nombre={`${solo} km`} />}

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
        <span className="flex items-center gap-2">
          <svg viewBox="-17 -17 34 34" aria-hidden="true" className="size-6">
            <circle r="14" fill="var(--color-fg-muted)" stroke={CONTORNO} strokeWidth="4" />
            <text textAnchor="middle" dominantBaseline="central" fontSize="15" fontWeight="900" fill="var(--color-surface)">
              R
            </text>
          </svg>
          Retorno (del color de su distancia)
        </span>
        <span>
          Elige una distancia para ver por qué carril va cada tramo y recorrerla con la bolita, indicación por indicación. En el Periférico se usa el cuerpo norte, de 2 carriles:
          uno para cada sentido.
        </span>
        <span className="text-[0.8rem]">Calles: © colaboradores de OpenStreetMap</span>
      </figcaption>
    </figure>
  );
}
