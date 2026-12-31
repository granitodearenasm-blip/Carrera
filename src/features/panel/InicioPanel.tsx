import { useMemo, type ReactNode } from 'react';
import { CircleCheck, Clock, ReceiptText } from 'lucide-react';
import { CONFIG } from '../../config';
import { miles, pesos, plural } from '../../shared/format';
import { Button } from '../../shared/ui/Button';
import type { Miembro } from '../../services/supabase/equipo';
import type { InscripcionPanel } from '../../services/supabase/panel';
import type { Reserva } from '../../services/supabase/reservas';
import { Barras, Bloque, Cifra, Cifras, Encabezado } from './Cifras';
import { porCanal } from './cuentas';
import { agruparReservas } from './reservas';
import { resumir, type Filtros, type Resumen } from './estadisticas';

/** Lo primero que se ve: cómo va la carrera, qué hay que atender hoy y qué kits preparar. */
export function InicioPanel({
  lista,
  equipo,
  reservas,
  verInscripciones,
}: {
  lista: InscripcionPanel[];
  equipo: Miembro[];
  reservas: Reserva[];
  verInscripciones: (f: Partial<Filtros>) => void;
}) {
  // Los que ya tienen corredor se cuentan como corredores
  const reservados = useMemo(() => agruparReservas(reservas, lista).reduce((s, g) => s + g.sinDatos.length, 0), [reservas, lista]);
  const r = useMemo(() => resumir(lista), [lista]);
  const canales = useMemo(() => porCanal(equipo, lista), [equipo, lista]);
  return (
    <div className="space-y-6">
      <Encabezado titulo="Así va la carrera">Lo que hay que atender hoy y cómo van las inscripciones. Las canceladas no se cuentan.</Encabezado>
      <Avance r={r} apartados={reservados} />
      <div className="grid gap-6 xl:grid-cols-2">
        <Bloque titulo="Por atender">
          <ul className="mt-3 divide-y divide-line">
            {r.porRevisar ? (
              <Pendiente
                icono={<ReceiptText size={20} aria-hidden="true" className="mt-0.5 shrink-0 text-info" />}
                titulo={plural(r.porRevisar, 'pago por revisar', 'pagos por revisar')}
                accion={<Button label="Revisar" variant="secondary" size="sm" onPress={() => verInscripciones({ estado: 'revisar' })} />}
              >
                Avisaron que ya pagaron. Busca el pago y márcalo como pagado.
              </Pendiente>
            ) : null}
            {r.vencidas ? (
              <Pendiente
                icono={<Clock size={20} aria-hidden="true" className="mt-0.5 shrink-0 text-danger" />}
                titulo={plural(r.vencidas, 'pago vencido', 'pagos vencidos')}
                accion={<Button label="Ver" variant="secondary" size="sm" onPress={() => verInscripciones({ estado: 'vencida' })} />}
              >
                Pasó su fecha límite y no han avisado que pagaron.
              </Pendiente>
            ) : null}
            {!r.porRevisar && !r.vencidas ? (
              <li className="flex items-center gap-3 py-3">
                <CircleCheck size={20} aria-hidden="true" className="shrink-0 text-success" /> Todo al día: no hay pagos por revisar ni vencidos.
              </li>
            ) : null}
          </ul>
        </Bloque>
        <Cifras>
          <Cifra valor={pesos(r.recaudado)} etiqueta="Ya pagado" />
          <Cifra valor={pesos(r.pendiente)} etiqueta="Falta por cobrar" />
        </Cifras>
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <Barras
          titulo="Quién trajo a los corredores"
          orden={['Negocios', 'Sin código']}
          conteo={{ Negocios: canales.negocio, 'Sin código': canales.directo, ...(canales.persona ? { 'Códigos del equipo': canales.persona } : {}) }}
        />
        <Barras titulo="Corredores por distancia" orden={CONFIG.categorias.map((c) => c.id)} conteo={r.porDistancia} />
        <Barras titulo="Playeras por talla" orden={CONFIG.tallas} conteo={r.porTalla} />
        <Barras titulo="Corredores por rama" orden={CONFIG.sexos} conteo={r.porSexo} />
      </div>
    </div>
  );
}

function Pendiente({ icono, titulo, children, accion }: { icono: ReactNode; titulo: string; children: ReactNode; accion: ReactNode }) {
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
      <div className="flex min-w-56 flex-1 gap-3">
        {icono}
        <div>
          <p className="font-bold">{titulo}</p>
          <p className="text-small text-fg-muted">{children}</p>
        </div>
      </div>
      {accion}
    </li>
  );
}

/** Los lugares de la carrera como una pista que se llena: pagados, por pagar, reservados y libres. */
function Avance({ r, apartados }: { r: Resumen; apartados: number }) {
  const { minimo, maximo, reservados } = CONFIG.numeros;
  const total = maximo - minimo + 1 - reservados.length;
  const porPagar = r.corredores - r.corredoresPagados;
  const libres = Math.max(0, total - r.corredores - apartados);
  const partes = [
    { nombre: 'Pagados', n: r.corredoresPagados, clase: 'bg-accent-soft' },
    { nombre: 'Por pagar', n: porPagar, clase: 'rayado-ink' },
    ...(apartados ? [{ nombre: 'Reservados sin corredor', n: apartados, clase: 'bg-on-ink/40' }] : []),
    { nombre: 'Lugares libres', n: libres, clase: 'bg-transparent' },
  ];
  return (
    <section aria-label="Lugares ocupados" className="bg-ink p-5 text-on-ink sm:p-7">
      <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="cifra text-[clamp(3.25rem,2.5rem+3vw,5rem)]">{miles(r.corredores)}</span>
        <span className="text-lead">
          corredores de {miles(total)} lugares, en {plural(r.inscripciones, 'inscripción', 'inscripciones')}
        </span>
      </p>
      <div aria-hidden="true" className="mt-5 flex h-6 border-[2px] border-on-ink">
        {partes.map((p) => (
          <div key={p.nombre} className={p.clase} style={{ width: `${(p.n / Math.max(1, total)) * 100}%` }} />
        ))}
      </div>
      <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-2 text-small">
        {partes.map((p) => (
          <div key={p.nombre} className="flex items-center gap-2">
            <span aria-hidden="true" className={`size-4 border-[2px] border-on-ink ${p.clase}`} />
            <dt>{p.nombre}</dt>
            <dd className="font-bold tabular-nums">{miles(p.n)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
