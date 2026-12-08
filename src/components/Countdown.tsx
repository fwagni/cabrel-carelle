import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { countdown } from '../lib/countdown';

/**
 * Compte à rebours en mois et jours : chiffres en Instrument Serif séparés par un losange.
 * `variant="ticket"` : version compacte pour le billet fermé.
 * Se met à jour à minuit (page laissée ouverte).
 */
export default function Countdown({ date, variant = 'poster', className = '' }: { date: string | null; variant?: 'poster' | 'ticket'; className?: string }) {
  const { t } = useTranslation();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(id);
  }, []);
  const c = countdown(date, now);
  if (!c) return null;
  if (c.state !== 'future') {
    return <p className={`countdown countdown--${variant} countdown--${c.state} ${className}`}>{t(c.state === 'today' ? 'hero.today' : 'hero.past')}</p>;
  }
  const units = [
    c.months > 0 && { n: c.months, label: t('countdown.months', { count: c.months }) },
    { n: c.days, label: t('countdown.days', { count: c.days }) },
  ].filter(Boolean) as { n: number; label: string }[];
  const spoken = units.map((u) => `${u.n} ${u.label}`).join(t('countdown.and'));
  return (
    <div className={`countdown countdown--${variant} ${className}`} role="timer" aria-label={t('countdown.aria', { left: spoken })}>
      <div className="countdown__units" aria-hidden="true">
        {units.map((u, i) => (
          <span className="countdown__unit" key={u.label}>
            {i > 0 && <span className="countdown__sep" />}
            <span className="countdown__num">{u.n}</span>
            <span className="countdown__label">{u.label}</span>
          </span>
        ))}
      </div>
      <span className="countdown__caption" aria-hidden="true">{t('countdown.caption')}</span>
    </div>
  );
}
