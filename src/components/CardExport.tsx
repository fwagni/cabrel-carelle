import { Suspense, useRef, useState } from 'react';
import { QRCodeCanvas } from './LazyQR';
import type { CardData } from '../lib/card';
import { DEFAULT_THEME } from '../lib/theme';

interface Labels {
  pdf: string;
  image: string;
  working: string;
  error: string;
}

/**
 * Boutons « Télécharger en PDF » et « Enregistrer en image » de la carte d'invitation (A5).
 * Le moteur de dessin (lib/card.ts) n'est chargé qu'au clic.
 */
export default function CardExport({ card, labels, filename, buttonClass }: { card: CardData; labels: Labels; filename: string; buttonClass: string }) {
  const qrBox = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState<'pdf' | 'image' | null>(null);
  const [error, setError] = useState(false);

  // Le QR code (et sa librairie) n'est créé qu'au premier clic.
  const [wantQr, setWantQr] = useState(false);
  const waitForQr = async () => {
    for (let i = 0; i < 150; i++) {
      const c = qrBox.current?.querySelector('canvas');
      if (c) return c;
      await new Promise((r) => setTimeout(r, 100));
    }
    throw new Error('QR');
  };

  const run = async (kind: 'pdf' | 'image') => {
    setBusy(kind);
    setError(false);
    setWantQr(true);
    try {
      const qr = await waitForQr();
      const { renderCard, cardToPdf, cardToImage, saveFile } = await import('../lib/card');
      const canvas = await renderCard(card, qr);
      if (kind === 'pdf') await saveFile(await cardToPdf(canvas), `${filename}.pdf`);
      else await saveFile(await cardToImage(canvas), `${filename}.jpg`);
    } catch {
      setError(true);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="card-export">
      <div ref={qrBox} hidden>
        {wantQr && (
          <Suspense fallback={null}>
            <QRCodeCanvas value={card.url} size={660} level="M" marginSize={0} bgColor="#FFFFFF" fgColor={card.theme?.navy || DEFAULT_THEME.navy} />
          </Suspense>
        )}
      </div>
      <button type="button" className={buttonClass} onClick={() => run('pdf')} disabled={busy !== null}>
        {busy === 'pdf' ? labels.working : labels.pdf}
      </button>
      <button type="button" className={buttonClass} onClick={() => run('image')} disabled={busy !== null}>
        {busy === 'image' ? labels.working : labels.image}
      </button>
      {error && <p className="card-export__error" role="alert">{labels.error}</p>}
    </div>
  );
}
