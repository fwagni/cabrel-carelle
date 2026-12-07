import { lazy } from 'react';

/**
 * QR codes chargés à la demande : un invité n'en a besoin qu'après avoir confirmé sa présence
 * (talon d'entrée) ou pour télécharger sa carte. Inutile de les mettre dans le premier chargement.
 */
export const QRCodeSVG = lazy(() => import('qrcode.react').then((m) => ({ default: m.QRCodeSVG })));
export const QRCodeCanvas = lazy(() => import('qrcode.react').then((m) => ({ default: m.QRCodeCanvas })));
