import { ClipboardList, House, LogOut, PiggyBank, RotateCw, Store, Users } from 'lucide-react';
import { miles } from '../../shared/format';
import { Button } from '../../shared/ui/Button';
import { salir } from '../../services/supabase/auth';

const SECCIONES = [
  { id: 'inicio', label: 'Inicio', icon: House },
  { id: 'inscripciones', label: 'Inscripciones', icon: ClipboardList },
  { id: 'negocios', label: 'Negocios', icon: Store },
  { id: 'equipo', label: 'Equipo Hanguk', icon: Users },
  { id: 'finanzas', label: 'Finanzas', icon: PiggyBank },
] as const;

export type SeccionPanel = (typeof SECCIONES)[number]['id'];
export const esSeccion = (s: string | null): s is SeccionPanel => SECCIONES.some((x) => x.id === s);

/** Menú del panel: columna fija en pantallas anchas; renglones de botones en el celular. */
export function Menu({
  activa,
  ir,
  porRevisar,
  correo,
  actualizar,
  cargando,
}: {
  activa: SeccionPanel;
  ir: (s: SeccionPanel) => void;
  porRevisar: number;
  correo: string;
  actualizar: () => void;
  cargando: boolean;
}) {
  return (
    <aside className="min-w-0 lg:sticky lg:top-6 lg:self-start">
      <nav aria-label="Secciones del panel">
        <ul className="flex flex-wrap gap-1 lg:flex-col">
          {SECCIONES.map(({ id, label, icon: Icono }) => (
            <li key={id} className="shrink-0">
              <button
                type="button"
                onClick={() => ir(id)}
                aria-current={id === activa ? 'page' : undefined}
                className={`flex min-h-11 w-full cursor-pointer items-center gap-2 px-3 text-left text-small font-bold whitespace-nowrap transition-colors duration-(--duration-fast) lg:gap-3 lg:px-4 ${
                  id === activa ? 'bg-ink text-on-ink' : 'text-fg hover:bg-hover'
                }`}
              >
                <Icono size={18} aria-hidden="true" strokeWidth={2.4} />
                {label}
                {id === 'inscripciones' && porRevisar ? (
                  <span className="ml-auto rounded-pill bg-info-soft px-2 text-[0.8125rem] text-info tabular-nums">
                    {miles(porRevisar)}
                    <span className="sr-only"> pagos por revisar</span>
                  </span>
                ) : null}
              </button>
            </li>
          ))}
        </ul>
      </nav>
      <div className="mt-3 flex flex-wrap items-center gap-2 border-t-[1.5px] border-line pt-3 lg:mt-6 lg:flex-col lg:items-stretch lg:pt-5">
        <p className="hidden text-small [overflow-wrap:anywhere] text-fg-muted lg:block lg:px-1">{correo}</p>
        <Button label="Actualizar" icon={RotateCw} variant="quiet" size="sm" onPress={actualizar} loading={cargando} />
        <Button label="Salir" icon={LogOut} variant="quiet" size="sm" onPress={() => void salir()} />
      </div>
    </aside>
  );
}
