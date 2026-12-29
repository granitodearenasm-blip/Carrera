import type { ReactNode } from 'react';
import { miles } from '../../shared/format';

// Piezas que se repiten en las secciones del panel.

/** Título de una sección con una frase que dice para qué sirve, y su acción si la tiene. */
export function Encabezado({ titulo, children, accion }: { titulo: string; children: ReactNode; accion?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h2 className="titulo">{titulo}</h2>
        <p className="mt-2 max-w-[65ch] text-fg-muted">{children}</p>
      </div>
      {accion}
    </div>
  );
}

/** Bloque con título. */
export function Bloque({ titulo, ayuda, children, className = '' }: { titulo: string; ayuda?: string; children: ReactNode; className?: string }) {
  return (
    <section aria-label={titulo} className={`bg-surface p-5 contorno-fino ${className}`}>
      <h3 className="text-[1.125rem] font-extrabold">{titulo}</h3>
      {ayuda ? <p className="mt-0.5 text-small text-fg-muted">{ayuda}</p> : null}
      {children}
    </section>
  );
}

/** Fila de cifras en un solo bloque, para leerlas juntas. */
export function Cifras({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <dl className={`grid gap-px bg-line contorno-fino ${className}`}>{children}</dl>;
}

export function Cifra({ valor, etiqueta, tono, nota }: { valor: string; etiqueta: string; tono?: 'danger' | 'success'; nota?: string }) {
  return (
    <div className="flex flex-col bg-surface p-5">
      <dt className="text-small font-semibold text-fg-muted">{etiqueta}</dt>
      <dd className={`mt-2 cifra text-[1.9rem] ${tono === 'danger' ? 'text-danger' : tono === 'success' ? 'text-success' : 'text-fg'}`}>{valor}</dd>
      {nota ? <dd className="mt-2 text-small text-fg-muted">{nota}</dd> : null}
    </div>
  );
}

/** Conteo por categoría: una sola serie, barras de un solo tono y el número escrito al lado. */
export function Barras({ titulo, orden, conteo }: { titulo: string; orden: readonly string[]; conteo: Record<string, number> }) {
  const max = Math.max(1, ...Object.values(conteo));
  const claves = [...orden, ...Object.keys(conteo).filter((k) => !orden.includes(k))];
  return (
    <Bloque titulo={titulo}>
      <table className="mt-3 w-full border-separate border-spacing-y-1.5 text-small">
        <caption className="sr-only">{titulo}</caption>
        <tbody>
          {claves.map((k) => {
            const n = conteo[k] ?? 0;
            return (
              <tr key={k}>
                <th scope="row" className="pr-3 text-left font-semibold whitespace-nowrap">
                  {k}
                </th>
                <td aria-hidden="true" className="w-full">
                  <div className="h-3 bg-outline" style={{ width: `${(n / max) * 100}%`, minWidth: n ? 4 : 0 }} />
                </td>
                <td className="pl-3 text-right font-bold tabular-nums">{miles(n)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </Bloque>
  );
}
