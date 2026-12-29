import { Check, MapPin, Store } from 'lucide-react';
import { CONFIG, type PuntoVenta } from '../../config';
import { pesos } from '../../shared/format';
import { Button } from '../../shared/ui/Button';
import { Seccion } from '../layout/Seccion';

const enMaps = (p: PuntoVenta) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${p.nombre}, ${p.direccion}`)}`;

// Lo mismo que pide el formulario, para no dar dos vueltas
const LLEVA = [
  'Nombre completo y edad de cada corredor',
  'La distancia y la talla de playera',
  'Un contacto de emergencia, con su teléfono',
  `${pesos(CONFIG.categorias[0]?.precio ?? 0)} en efectivo por corredor`,
];

/** Inscripción física: los puntos de venta autorizados, cómo llegar y qué llevar. */
export function PuntosInscripcion() {
  if (!CONFIG.puntosVenta.length) return null;
  return (
    <Seccion
      id="puntos-de-venta"
      ko="현장 접수"
      titulo="Inscríbete en persona"
      entrada="¿Prefieres hacerlo cara a cara? Ven a un punto de venta autorizado. Si ya te inscribiste en la página, aquí también puedes pagar en efectivo con tu folio."
    >
      <div className="mt-12 grid gap-8 lg:grid-cols-12 lg:items-start">
        <ul className="grid gap-6 lg:col-span-7">
          {CONFIG.puntosVenta.map((p) => (
            <li key={p.nombre} className="flex gap-4 rounded-xl bg-surface p-6 estampa sm:gap-6 sm:p-8">
              <Store size={36} aria-hidden="true" className="shrink-0 text-danger" />
              <div>
                <h3 className="titulo">{p.nombre}</h3>
                <address className="mt-2 text-lead not-italic">{p.direccion}</address>
                <Button label="Cómo llegar" icon={MapPin} variant="secondary" href={enMaps(p)} className="mt-5" />
              </div>
            </li>
          ))}
        </ul>
        <div className="lg:col-span-5 lg:pl-4">
          <h3 className="subtitulo">Lleva contigo</h3>
          <ul className="mt-4 space-y-2.5">
            {LLEVA.map((x) => (
              <li key={x} className="flex gap-2.5">
                <Check size={19} strokeWidth={3} aria-hidden="true" className="mt-0.5 shrink-0 text-success" />
                {x}
              </li>
            ))}
          </ul>
          <p className="mt-5 text-small text-fg-muted">Para cuidar tu dinero, paga solo en los lugares de esta lista.</p>
        </div>
      </div>
    </Seccion>
  );
}
