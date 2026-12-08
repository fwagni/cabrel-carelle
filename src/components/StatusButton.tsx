import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { countdown } from '../lib/countdown';
import type { Lang, Theme } from '../lib/types';

/**
 * « Image pour mon statut WhatsApp » : crée l'image du compte à rebours (lib/status.ts, chargé au clic)
 * puis ouvre le partage du téléphone, où l'on choisit WhatsApp → Statut. Sur ordinateur : téléchargement.
 * Masqué une fois le mariage passé.
 */
export default function StatusButton(props: { couple: string; weddingDate: string | null; lang: Lang; theme?: Theme | null; className?: string }) {
  const { couple, weddingDate, lang, theme, className = 'btn-c btn-c--line' } = props;
  const { i18n } = useTranslation();
  const t = i18n.getFixedT(lang);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const c = countdown(weddingDate);
  if (!c || c.state === 'past') return null;

  const run = async () => {
    setBusy(true);
    setError(false);
    try {
      const { shareStatus } = await import('../lib/status');
      await shareStatus({
        couple,
        weddingDate,
        lang,
        theme,
        text: {
          kicker: t('countdown.imageKicker'),
          caption: t('countdown.caption'),
          today: t('hero.today'),
          months: (n) => t('countdown.months', { count: n }),
          days: (n) => t('countdown.days', { count: n }),
        },
      });
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button type="button" className={`status-btn ${className}`} onClick={run} disabled={busy}>
        <svg viewBox="0 0 24 24" aria-hidden="true" width="18" height="18">
          <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.6" strokeDasharray="3.2 2.4" />
          <circle cx="12" cy="12" r="3.2" fill="currentColor" />
        </svg>
        {busy ? t('countdown.sharing') : t('countdown.share')}
      </button>
      {error && <p className="status-btn__error" role="alert">{t('countdown.shareError')}</p>}
    </>
  );
}
