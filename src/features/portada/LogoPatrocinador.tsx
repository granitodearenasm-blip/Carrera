import type { Patrocinador } from '../../config';

const ruta = (archivo: string) => `${import.meta.env.BASE_URL}img/patrocinadores/${archivo}`;

/**
 * Logo de un patrocinador en un solo color: el del texto que lo rodea (currentColor).
 * El archivo funciona como máscara, así todos los logos se ven como una sola colección en cualquier fondo.
 * className fija el tamaño; el logo se ajusta dentro sin deformarse.
 */
export function LogoPatrocinador({ p, className = '' }: { p: Patrocinador; className?: string }) {
  const mascara = `url("${ruta(p.logo)}") center / contain no-repeat`;
  return <span role="img" aria-label={p.nombre} className={`block bg-current ${className}`} style={{ mask: mascara, WebkitMask: mascara }} />;
}
