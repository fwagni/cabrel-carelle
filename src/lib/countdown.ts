/**
 * Compte à rebours jusqu'au mariage, en mois et jours de calendrier, à l'heure du Cameroun.
 * Ex. du 8 décembre au 13 février : 2 mois et 5 jours (et non « 67 jours »).
 */
import { TZ } from './format';

export type CountdownState = 'future' | 'today' | 'past';

export interface Countdown {
  state: CountdownState;
  months: number;
  days: number;
  /** Nombre total de jours restants (J-67). */
  totalDays: number;
}

/** Date du jour au Cameroun, au format AAAA-MM-JJ. */
export const todayDouala = (now = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(now);

const utc = (iso: string) => {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return { y, m, d, t: Date.UTC(y, m - 1, d) };
};
const daysInMonth = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();

export function countdown(weddingDate: string | null | undefined, now = new Date()): Countdown | null {
  if (!weddingDate || !/^\d{4}-\d{2}-\d{2}/.test(weddingDate)) return null;
  const from = utc(todayDouala(now));
  const to = utc(weddingDate);
  const totalDays = Math.round((to.t - from.t) / 86400000);
  if (totalDays < 0) return { state: 'past', months: 0, days: 0, totalDays };
  if (totalDays === 0) return { state: 'today', months: 0, days: 0, totalDays };

  // Mois entiers, puis jours restants depuis la date « aujourd'hui + n mois » (jour borné à la fin du mois).
  let months = (to.y - from.y) * 12 + (to.m - from.m);
  const anchor = (n: number) => {
    const total = from.m - 1 + n;
    const y = from.y + Math.floor(total / 12);
    const m = (total % 12) + 1;
    return Date.UTC(y, m - 1, Math.min(from.d, daysInMonth(y, m)));
  };
  if (anchor(months) > to.t) months -= 1;
  const days = Math.round((to.t - anchor(months)) / 86400000);
  return { state: 'future', months, days, totalDays };
}
