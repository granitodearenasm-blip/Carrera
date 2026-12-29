import { useMemo } from 'react';
import { Copy, Link2, ListFilter, Store } from 'lucide-react';
import { miles, pesos } from '../../shared/format';
import { Badge } from '../../shared/ui/Badge';
import { Button } from '../../shared/ui/Button';
import { EmptyState } from '../../shared/ui/EmptyState';
import { useCopiar } from '../../shared/ui/useCopiar';
import { useToast } from '../../shared/ui/Toast';
import { cambiarActivo, linkInvitacion, type Miembro } from '../../services/supabase/equipo';
import type { InscripcionPanel } from '../../services/supabase/panel';
import { AltaVendedor } from './AltaVendedor';
import { Cifra, Cifras, Encabezado } from './Cifras';
import { desempenoEquipo, type DesempenoMiembro } from './cuentas';

/** Negocios: alta de códigos y lo que ha vendido cada uno. */
export function Vendedores({
  equipo,
  lista,
  recargar,
  verInscripciones,
}: {
  equipo: Miembro[];
  lista: InscripcionPanel[];
  recargar: () => void;
  verInscripciones: (vendedor: string) => void;
}) {
  const toast = useToast();
  const filas = useMemo(
    () =>
      desempenoEquipo(
        equipo.filter((m) => m.tipo === 'negocio'),
        lista,
      ),
    [equipo, lista],
  );
  const suma = (f: (x: DesempenoMiembro) => number) => filas.reduce((s, x) => s + f(x), 0);

  const alternar = (m: Miembro) =>
    cambiarActivo(m.id, !m.activo)
      .then(() => {
        toast.show({ message: m.activo ? `El código de ${m.nombre} quedó en pausa` : `El código de ${m.nombre} vuelve a funcionar`, tone: 'success' });
        recargar();
      })
      .catch(() => toast.show({ message: 'No se pudo cambiar. Intenta de nuevo.', tone: 'danger' }));

  return (
    <div className="space-y-6">
      <Encabezado titulo="Negocios que venden">
        Dale un código a cada negocio. Quien se inscribe lo escribe antes de confirmar, o entra con el link del negocio, y aquí se cuenta la venta.
      </Encabezado>
      <Cifras className="sm:grid-cols-2 xl:grid-cols-4">
        <Cifra valor={miles(filas.filter((f) => f.miembro.activo).length)} etiqueta="Negocios activos" />
        <Cifra valor={miles(suma((f) => f.corredores))} etiqueta="Corredores inscritos" />
        <Cifra valor={pesos(suma((f) => f.recaudado))} etiqueta="Ya pagado" />
        <Cifra valor={pesos(suma((f) => f.porCobrar))} etiqueta="Falta por cobrar" />
      </Cifras>
      <AltaVendedor usados={equipo.map((m) => m.codigo)} alAgregar={recargar} />
      {filas.length === 0 ? (
        <EmptyState icon={Store} title="Todavía no hay negocios">
          Crea el primer código arriba y compártelo con el negocio.
        </EmptyState>
      ) : (
        <section aria-label="Ventas de cada negocio">
          <p className="mb-3 text-small text-fg-muted">De más a menos corredores. Al pausar un código deja de aceptarse, pero sus ventas se conservan.</p>
          <ul className="divide-y divide-line bg-surface contorno-fino">
            {filas.map((f) => (
              <Fila key={f.miembro.id} f={f} alternar={() => void alternar(f.miembro)} ver={() => verInscripciones(f.miembro.id)} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function Fila({ f, alternar, ver }: { f: DesempenoMiembro; alternar: () => void; ver: () => void }) {
  const copiar = useCopiar();
  const m = f.miembro;
  const datos = [
    ['Corredores', miles(f.corredores)],
    ['Ya pagaron', miles(f.corredoresPagados)],
    ['Pagado', pesos(f.recaudado)],
    ['Por cobrar', pesos(f.porCobrar)],
  ];
  return (
    <li className="p-5">
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] xl:items-center">
        <div className="min-w-0">
          <h3 className="flex flex-wrap items-center gap-2 text-[1.125rem] font-extrabold">
            {m.nombre}
            {m.activo ? null : <Badge>En pausa</Badge>}
          </h3>
          <button
            type="button"
            onClick={() => void copiar(m.codigo.toUpperCase(), 'Código copiado')}
            aria-label={`Copiar el código ${m.codigo.toUpperCase()}`}
            className={`mt-2 inline-flex min-h-11 max-w-full cursor-pointer items-center gap-2 border-[2px] border-dashed border-line-strong px-3 text-left font-bold tracking-[0.06em] [overflow-wrap:anywhere] hover:bg-hover ${m.activo ? '' : 'text-fg-muted line-through'}`}
          >
            {m.codigo.toUpperCase()}
            <Copy size={16} aria-hidden="true" className="shrink-0" />
          </button>
        </div>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
          {datos.map(([etiqueta, valor]) => (
            <div key={etiqueta}>
              <dt className="text-small text-fg-muted">{etiqueta}</dt>
              <dd className="mt-0.5 text-[1.25rem] font-extrabold tabular-nums">{valor}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button
          label="Copiar link"
          icon={Link2}
          variant="quiet"
          size="sm"
          onPress={() => void copiar(linkInvitacion(m.codigo), 'Link copiado: ya lleva el código puesto')}
          disabled={!m.activo}
        />
        <Button label="Ver inscripciones" icon={ListFilter} variant="quiet" size="sm" onPress={ver} disabled={!f.inscripciones} />
        <Button label={m.activo ? 'Pausar' : 'Activar'} variant="quiet" size="sm" onPress={alternar} />
      </div>
    </li>
  );
}
