import type { Theme } from './types';

/** Couleurs du mariage de Cabrel & Carelle : bleu marine et terracotta. */
export const DEFAULT_THEME: Theme = {
  navy: '#14213D',
  marine: '#22375A',
  terra: '#AE5433',
  sand: '#EBCDB7',
  ivory: '#F7F1E9',
};

export const PRESETS: { name: string; theme: Theme }[] = [
  { name: 'Marine et terracotta (Cabrel & Carelle)', theme: DEFAULT_THEME },
  { name: 'Indigo et ocre', theme: { navy: '#161B3D', marine: '#2B3270', terra: '#A9671E', sand: '#EBD5A8', ivory: '#F8F3E6' } },
  { name: 'Sauge et argile', theme: { navy: '#1F2E28', marine: '#3E5A4C', terra: '#A55A3C', sand: '#E3D3BF', ivory: '#F6F2EA' } },
  { name: 'Prune et cuivre', theme: { navy: '#2A1626', marine: '#4A2843', terra: '#A35A35', sand: '#E8CDBE', ivory: '#FAF3EF' } },
];

export function applyTheme(theme: Theme | null | undefined) {
  const t = { ...DEFAULT_THEME, ...(theme || {}) };
  const root = document.documentElement.style;
  root.setProperty('--navy', t.navy);
  root.setProperty('--marine', t.marine);
  root.setProperty('--terra', t.terra);
  root.setProperty('--sand', t.sand);
  root.setProperty('--ivory', t.ivory);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t.navy);
}

/** Initiales du monogramme : « Cabrel & Carelle » → « C&C ». */
export function monogram(coupleNames: string) {
  const parts = coupleNames.split(/&| et | and /i).map((p) => p.trim()).filter(Boolean);
  if (parts.length < 2) return coupleNames.slice(0, 2).toUpperCase();
  return `${parts[0][0]}&${parts[1][0]}`.toUpperCase();
}
