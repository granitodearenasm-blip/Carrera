// Ilustraciones con el trazo del logo de Granito: contorno café grueso, relleno amarillo, puntas redondas.
// Decorativas (aria-hidden): el texto de alrededor dice lo importante.

const TRAZO = { stroke: 'var(--color-outline)', strokeWidth: 7, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

/** Sello taegeuk: el círculo rojo y azul de la bandera coreana con "한국". */
export function SelloTaegeuk({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={className}>
      <circle cx="50" cy="50" r="46" fill="#0047A0" />
      <path d="M4 50a46 46 0 0 1 92 0a23 23 0 0 1-46 0a23 23 0 0 0-46 0Z" fill="#CD2E3A" />
      <circle cx="50" cy="50" r="46" fill="none" stroke="var(--color-on-accent)" strokeWidth="5" />
      <text x="50" y="62" textAnchor="middle" fontFamily="Jua, sans-serif" fontSize="32" fill="#fff" stroke="var(--color-on-accent)" strokeWidth="1.2" paintOrder="stroke">
        한국
      </text>
    </svg>
  );
}

/** Playera dry-fit con el contorno del logo. */
export function Playera({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 110" aria-hidden="true" className={className}>
      <path
        d="M40 8 L22 16 L6 38 L22 50 L28 42 L28 102 L92 102 L92 42 L98 50 L114 38 L98 16 L80 8 C76 18 68 22 60 22 C52 22 44 18 40 8Z"
        fill="var(--color-surface)"
        {...TRAZO}
        strokeWidth={5}
      />
      <path d="M28 62 H92" stroke="#CD2E3A" strokeWidth="6" />
      <path d="M28 70 H92" stroke="#0047A0" strokeWidth="6" />
    </svg>
  );
}

/** Medalla temática con listón saekdong. */
export function Medalla({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" aria-hidden="true" className={className}>
      <path d="M38 6 L60 50 L82 6" fill="none" stroke="var(--color-outline)" strokeWidth="5" />
      <path d="M40 6 L52 30" stroke="#CD2E3A" strokeWidth="9" />
      <path d="M80 6 L68 30" stroke="#0047A0" strokeWidth="9" />
      <circle cx="60" cy="78" r="34" fill="var(--color-accent)" {...TRAZO} strokeWidth={5} />
      <circle cx="60" cy="78" r="22" fill="none" stroke="var(--color-outline)" strokeWidth="3" strokeDasharray="4 5" />
      <text x="60" y="88" textAnchor="middle" fontFamily="Jua, sans-serif" fontSize="22" fill="var(--color-outline)">
        완주
      </text>
    </svg>
  );
}

/** Morral de cordones con las franjas de la playera. */
export function Morral({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 110" aria-hidden="true" className={className}>
      <path d="M40 24 C20 44 16 74 24 98 M80 24 C100 44 104 74 96 98" fill="none" stroke="var(--color-outline)" strokeWidth="4" strokeLinecap="round" />
      <path d="M36 10 L84 10 L78 26 C90 42 94 74 92 102 L28 102 C26 74 30 42 42 26Z" fill="var(--color-surface)" {...TRAZO} strokeWidth={5} />
      <path d="M42 26 H78" stroke="var(--color-outline)" strokeWidth="5" strokeLinecap="round" />
      <path d="M31 66 H89" stroke="#CD2E3A" strokeWidth="6" />
      <path d="M31 74 H89" stroke="#0047A0" strokeWidth="6" />
    </svg>
  );
}

/** Snack de fruta: una manzana con su hoja. */
export function Fruta({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 110" aria-hidden="true" className={className}>
      <path
        d="M60 34 C50 24 22 24 20 54 C18 80 36 104 48 102 C54 101 56 99 60 99 C64 99 66 101 72 102 C84 104 102 80 100 54 C98 24 70 24 60 34Z"
        fill="var(--color-accent)"
        {...TRAZO}
        strokeWidth={5}
      />
      <path d="M60 34 C60 24 58 16 54 10" fill="none" stroke="var(--color-outline)" strokeWidth="5" strokeLinecap="round" />
      <path d="M62 22 C68 8 80 6 90 8 C88 20 76 26 62 22Z" fill="var(--color-success)" stroke="var(--color-outline)" strokeWidth="4" strokeLinejoin="round" />
      <path d="M34 56 C34 48 38 43 44 42" fill="none" stroke="var(--color-surface)" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}
