import { useEffect, useRef, useState } from 'react';
import { COUPLE_PHOTO, PHOTO_SIZES } from '../lib/photo';

/**
 * La photo du couple en <picture> : AVIF, puis WebP, puis JPEG, à la largeur affichée.
 * `onReady` signale la fin du chargement (pour le fondu depuis l'aperçu flou).
 * Rendue cachée sous le billet fermé, elle se télécharge pendant que l'invité le regarde :
 * à l'ouverture, elle est déjà là (même adresse, servie par le cache du navigateur).
 */
export default function CouplePicture({ alt, className, onReady }: { alt: string; className?: string; onReady?: () => void }) {
  const img = useRef<HTMLImageElement>(null);
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (img.current?.complete && img.current.naturalWidth > 0) setDone(true);
  }, []);
  useEffect(() => {
    if (done) onReady?.();
  }, [done, onReady]);
  if (!COUPLE_PHOTO) return null;
  return (
    <picture>
      <source type="image/avif" srcSet={COUPLE_PHOTO.avif} sizes={PHOTO_SIZES} />
      <source type="image/webp" srcSet={COUPLE_PHOTO.webp} sizes={PHOTO_SIZES} />
      <img
        ref={img}
        className={className}
        src={COUPLE_PHOTO.jpg}
        alt={alt}
        width={COUPLE_PHOTO.width}
        height={COUPLE_PHOTO.height}
        decoding="async"
        style={{ objectPosition: COUPLE_PHOTO.focus }}
        onLoad={() => setDone(true)}
      />
    </picture>
  );
}
