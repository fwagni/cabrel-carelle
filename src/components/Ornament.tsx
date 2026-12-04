/**
 * Ornements de Cabrel & Carelle : l'arche (fenêtre en terre cuite) et la bande « tissée »
 * (losanges et triangles, comme un ruban de tissu tissé). Couleurs via currentColor / variables CSS.
 */

/** Monogramme dans une arche : sert de marque (accueil, connexion, billet). */
export function ArchMark({ text, className = '' }: { text: string; className?: string }) {
  return (
    <span className={`mark ${className}`} aria-hidden="true">
      <span className="mark__text">{text}</span>
    </span>
  );
}

/** Bande tissée horizontale : une ligne de losanges pleins et creux qui alternent. */
export function Weave({ className = '', count = 9 }: { className?: string; count?: number }) {
  const w = count * 24;
  return (
    <svg className={`weave ${className}`} viewBox={`0 0 ${w} 16`} preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <line x1="0" y1="8" x2={w} y2="8" stroke="currentColor" strokeWidth="1" opacity=".5" />
      {Array.from({ length: count }, (_, i) => {
        const cx = 12 + i * 24;
        const d = `M${cx} 1 L${cx + 7} 8 L${cx} 15 L${cx - 7} 8 Z`;
        return i % 2 ? (
          <path key={i} d={d} fill="none" stroke="currentColor" strokeWidth="1.4" />
        ) : (
          <path key={i} d={d} fill="currentColor" />
        );
      })}
    </svg>
  );
}

/** Petite arche pleine, utilisée pour la pluie de fête et les puces. */
export function ArchGlyph({ size = 18, className = '' }: { size?: number; className?: string }) {
  return (
    <svg className={className} width={size} height={size * 1.25} viewBox="0 0 16 20" aria-hidden="true">
      <path d="M0 20 V8 A8 8 0 0 1 16 8 V20 Z" fill="currentColor" />
    </svg>
  );
}
