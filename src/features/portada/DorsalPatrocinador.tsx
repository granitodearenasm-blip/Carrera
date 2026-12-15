import type { Patrocinador } from '../../config';
import { LogoPatrocinador } from './LogoPatrocinador';

const HOYOS = ['top-[0.7em] left-[0.7em]', 'top-[0.7em] right-[0.7em]', 'bottom-[0.7em] left-[0.7em]', 'bottom-[0.7em] right-[0.7em]'];

/**
 * El patrocinador como un dorsal más de la carrera: marino con contorno y sombra estampada, franja del uniforme,
 * cuatro orificios para los seguros y talón con su nombre. Escala con `font-size`; `alto` fija el espacio del logo.
 * Con url, todo el dorsal es el enlace; al pasar el puntero se ladea como recién prendido y el logo se ilumina.
 */
export function DorsalPatrocinador({ p, alto, className = '' }: { p: Patrocinador; alto: string; className?: string }) {
  const contenido = (
    <>
      {HOYOS.map((h) => (
        <span key={h} aria-hidden="true" className={`absolute z-10 size-[0.85em] rounded-full border-[0.12em] border-outline bg-page ${h}`} />
      ))}
      <span aria-hidden="true" className="block h-[0.7em] border-b-[0.18em] border-outline saekdong" />
      <span className="flex items-center justify-center px-[2.4em] py-[1.4em]">
        <LogoPatrocinador p={p} className={`w-full text-on-ink transition-colors group-hover:text-accent-soft ${alto}`} />
      </span>
      <span aria-hidden="true" className="mx-[1em] block h-[0.6em] perforado [--perforado:var(--color-on-ink-muted)]" />
      <span className="flex items-center justify-between gap-3 px-[2.2em] pt-[0.35em] pb-[0.9em] text-[0.82em] font-bold text-on-ink-muted">
        <span className="truncate">{p.nombre}</span>
        <span lang="ko" className="shrink-0">
          한국 런
        </span>
      </span>
    </>
  );
  const forma = `group relative block overflow-hidden rounded-[1.4em] border-[0.22em] border-outline bg-ink shadow-[0.45em_0.55em_0_0_var(--color-stamp)] ${className}`;
  return p.url ? (
    <a href={p.url} target="_blank" rel="noopener" className={`${forma} transition-transform duration-200 hover:-translate-y-1 hover:-rotate-1`}>
      {contenido}
    </a>
  ) : (
    <div className={forma}>{contenido}</div>
  );
}
