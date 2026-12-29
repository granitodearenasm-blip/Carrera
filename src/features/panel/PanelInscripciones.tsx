import { useMemo, useState } from 'react';
import { Download, Inbox, SearchX } from 'lucide-react';
import { plural } from '../../shared/format';
import { Button } from '../../shared/ui/Button';
import { EmptyState } from '../../shared/ui/EmptyState';
import type { Miembro } from '../../services/supabase/equipo';
import type { InscripcionPanel } from '../../services/supabase/panel';
import { Encabezado } from './Cifras';
import { Detalle } from './Detalle';
import { comoCsv, filtrar, SIN_FILTROS, type Filtros } from './estadisticas';
import { FiltrosPanel } from './FiltrosPanel';
import { Lista } from './Lista';

/** Todas las inscripciones: búsqueda, filtros, lista y detalle. */
export function PanelInscripciones({
  lista,
  equipo,
  filtros,
  setFiltros,
  recargar,
}: {
  lista: InscripcionPanel[];
  equipo: Miembro[];
  filtros: Filtros;
  setFiltros: (f: Filtros) => void;
  recargar: () => void;
}) {
  const [abierta, setAbierta] = useState<string | null>(null);
  const visibles = useMemo(() => filtrar(lista, filtros), [lista, filtros]);
  const vendedores = useMemo(() => new Map(equipo.map((m) => [m.id, m.nombre])), [equipo]);
  const actual = lista.find((i) => i.id === abierta) ?? null;
  const hayFiltros = JSON.stringify(filtros) !== JSON.stringify(SIN_FILTROS);

  const exportar = () => {
    const url = URL.createObjectURL(new Blob([comoCsv(visibles, equipo)], { type: 'text/csv;charset=utf-8' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `hanguk-run-inscripciones-${new Date().toISOString().slice(0, 10)}.csv` });
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <Encabezado
        titulo="Inscripciones"
        accion={<Button label="Descargar para Excel" icon={Download} variant="secondary" size="sm" onPress={exportar} disabled={!visibles.length} />}
      >
        Toca una para ver a sus corredores, marcar su pago o cancelarla. La descarga lleva solo las que estás viendo.
      </Encabezado>
      {lista.length === 0 ? (
        <EmptyState icon={Inbox} title="Todavía no hay inscripciones">
          Aparecerán aquí en cuanto alguien termine su registro en la página.
        </EmptyState>
      ) : (
        <>
          <FiltrosPanel lista={lista} equipo={equipo} f={filtros} cambiar={setFiltros} />
          <div className="my-2! flex min-h-11 flex-wrap items-center gap-x-4">
            <p className="text-small text-fg-muted" aria-live="polite">
              {visibles.length === lista.length
                ? plural(lista.length, 'inscripción', 'inscripciones')
                : `${visibles.length} de ${plural(lista.length, 'inscripción', 'inscripciones')}`}
            </p>
            {hayFiltros ? <Button label="Quitar filtros" variant="link" onPress={() => setFiltros(SIN_FILTROS)} /> : null}
          </div>
          {visibles.length ? (
            <Lista lista={visibles} vendedores={vendedores} abrir={(i) => setAbierta(i.id)} />
          ) : (
            <EmptyState icon={SearchX} title="Nada coincide con la búsqueda" />
          )}
        </>
      )}
      <Detalle key={actual?.id} ins={actual} equipo={equipo} onClose={() => setAbierta(null)} alCambiar={recargar} />
    </div>
  );
}
