import { fechaHora, pesos, plural } from '../../shared/format';
import type { InscripcionPanel } from '../../services/supabase/panel';
import { EstadoBadge } from './EstadoBadge';

const COLUMNAS = ['Quién', 'Números', 'Pago', 'Total', 'Vendió', 'Folio y fecha'];

/** Inscripciones en tabla (tarjetas en el celular). Toda la fila abre el detalle. */
export function Lista({ lista, vendedores, abrir }: { lista: InscripcionPanel[]; vendedores: Map<string, string>; abrir: (i: InscripcionPanel) => void }) {
  const celda = 'px-4 md:py-3 md:align-top';
  return (
    <div className="bg-surface contorno-fino">
      <table className="block w-full text-small md:table">
        <caption className="sr-only">Inscripciones</caption>
        <thead className="hidden border-b-[1.5px] border-line text-left text-fg-muted md:table-header-group">
          <tr>
            {COLUMNAS.map((c) => (
              <th key={c} scope="col" className={`px-4 py-3 font-semibold ${c === 'Total' ? 'text-right' : ''}`}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="block divide-y divide-line md:table-row-group">
          {lista.map((i) => (
            <tr key={i.id} className={`relative grid grid-cols-[1fr_auto] gap-y-1 py-4 hover:bg-hover md:table-row ${i.estadoPago === 'cancelado' ? 'text-fg-muted' : ''}`}>
              <td className={celda}>
                <button
                  type="button"
                  onClick={() => abrir(i)}
                  className="cursor-pointer text-left text-body font-bold underline-offset-4 before:absolute before:inset-0 before:content-[''] hover:underline"
                >
                  {i.tipo === 'Grupo' ? i.grupo : i.corredores[0]?.nombre}
                </button>
                {i.tipo === 'Grupo' ? <span className="block text-fg-muted">Grupo de {plural(i.corredores.length, 'corredor', 'corredores')}</span> : null}
              </td>
              <td className={`${celda} order-3 tabular-nums md:max-w-40`}>{i.corredores.map((c) => `#${c.numero}`).join(', ')}</td>
              <td className={`${celda} order-1 text-right md:text-left`}>
                <EstadoBadge ins={i} />
              </td>
              <td className={`${celda} order-4 text-right font-bold tabular-nums`}>{pesos(i.total)}</td>
              <td className={`${celda} order-5`}>{(i.equipoId && vendedores.get(i.equipoId)) || <span className="text-fg-muted">Sin código</span>}</td>
              <td className={`${celda} order-6 text-right whitespace-nowrap text-fg-muted md:text-left`}>
                <span className="font-semibold tabular-nums">{i.folio}</span>
                <span className="ml-2 md:ml-0 md:block">{fechaHora(i.creado)}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
