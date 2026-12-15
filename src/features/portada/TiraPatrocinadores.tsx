import { LogoPatrocinador } from './LogoPatrocinador';
import { patrocinadoresEnOrden } from './nivelesPatrocinio';

/** "Con el apoyo de": los logos de todos los patrocinadores, del nivel más alto al más bajo. */
export function TiraPatrocinadores({ fondo = 'tema', className = '' }: { fondo?: 'tema' | 'oscuro'; className?: string }) {
  const lista = patrocinadoresEnOrden();
  if (!lista.length) return null;
  return (
    <div className={className}>
      <p className={`text-small font-semibold ${fondo === 'oscuro' ? 'text-on-ink-muted' : 'text-fg-muted'}`}>Con el apoyo de</p>
      <ul className={`mt-4 flex flex-wrap items-center gap-x-8 gap-y-5 ${fondo === 'oscuro' ? 'text-on-ink' : 'text-fg'}`}>
        {lista.map((p) => (
          <li key={p.nombre}>
            {p.url ? (
              <a
                href={p.url}
                target="_blank"
                rel="noopener"
                className={`block rounded-sm transition-colors ${fondo === 'oscuro' ? 'hover:text-accent-soft' : 'hover:text-accent'}`}
              >
                <LogoPatrocinador p={p} className={p.nivel === 'platino' ? 'h-12 w-32' : 'h-9 w-24'} />
              </a>
            ) : (
              <LogoPatrocinador p={p} className={p.nivel === 'platino' ? 'h-12 w-32' : 'h-9 w-24'} />
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
