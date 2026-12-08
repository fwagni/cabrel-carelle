/**
 * Image « compte à rebours » au format statut WhatsApp (1080 × 1920, 9:16), dessinée dans le navigateur.
 * Photo du couple dans l'arche (filet terre cuite décalé), prénoms, mois et jours restants, date.
 * Chargé à la demande (import dynamique) : ne pèse rien tant qu'on ne clique pas.
 */
import { BODY, DISPLAY, archPath, loadFonts, mix, saveFile, weave } from './card';
import { countdown } from './countdown';
import { fmtLongDate } from './format';
import { COUPLE_PHOTO } from './photo';
import { DEFAULT_THEME } from './theme';
import type { Lang, Theme } from './types';

const W = 1080;
const H = 1920;

export interface StatusData {
  couple: string;
  weddingDate: string | null;
  lang: Lang;
  theme?: Theme | null;
  /** Textes traduits (i18n) : mêmes libellés que sur l'invitation. */
  text: { kicker: string; caption: string; today: string; months: (n: number) => string; days: (n: number) => string };
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(src));
    img.src = src;
  });
}

/** Texte espacé lettre à lettre (ctx.letterSpacing n'existe pas partout), centré sur cx. */
function spaced(ctx: CanvasRenderingContext2D, text: string, cx: number, y: number, spacing: number) {
  const chars = [...text];
  const width = chars.reduce((w, c) => w + ctx.measureText(c).width, 0) + spacing * (chars.length - 1);
  let x = cx - width / 2;
  ctx.textAlign = 'left';
  for (const c of chars) {
    ctx.fillText(c, x, y);
    x += ctx.measureText(c).width + spacing;
  }
  ctx.textAlign = 'center';
}

function lozenge(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(cx + r, cy);
  ctx.lineTo(cx, cy + r);
  ctx.lineTo(cx - r, cy);
  ctx.closePath();
}

export async function renderStatus(d: StatusData) {
  const t = { ...DEFAULT_THEME, ...(d.theme || {}) };
  await loadFonts();
  const photo = COUPLE_PHOTO
    ? await loadImage(COUPLE_PHOTO.canvas).catch(() => loadImage(COUPLE_PHOTO!.jpg)).catch(() => null)
    : null;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  // Fond : bleu nuit, halo marine en haut, trame de losanges très discrète.
  ctx.fillStyle = t.navy;
  ctx.fillRect(0, 0, W, H);
  const halo = ctx.createRadialGradient(W / 2, 560, 60, W / 2, 560, 900);
  halo.addColorStop(0, mix(t.marine, t.navy, 0.15));
  halo.addColorStop(1, t.navy);
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.globalAlpha = 0.06;
  ctx.fillStyle = t.sand;
  for (let y = 40, row = 0; y < H; y += 72, row++) {
    for (let x = row % 2 ? 76 : 40; x < W; x += 72) {
      lozenge(ctx, x, y, 5);
      ctx.fill();
    }
  }
  ctx.restore();

  // Surtitre
  ctx.fillStyle = t.sand;
  ctx.font = `600 30px ${BODY}`;
  spaced(ctx, d.text.kicker.toUpperCase(), W / 2, 150, 7);

  // Photo dans l'arche, filet terre cuite décalé derrière
  const aw = 680;
  const ah = 860;
  const ax = (W - aw) / 2;
  const ay = 215;
  // Filet ouvert en bas (seulement les côtés et l'arc), qui s'arrête sur le seuil.
  ctx.save();
  ctx.strokeStyle = t.terra;
  ctx.lineWidth = 4;
  const off = 26;
  const r = aw / 2;
  ctx.beginPath();
  ctx.moveTo(ax - off, ay + ah);
  ctx.lineTo(ax - off, ay + off + r);
  ctx.arc(ax - off + r, ay + off + r, r, Math.PI, 0);
  ctx.lineTo(ax - off + aw, ay + off + r + 40);
  ctx.stroke();
  ctx.restore();
  ctx.save();
  const arch = archPath(ax, ay, aw, ah);
  ctx.clip(arch);
  ctx.fillStyle = mix(t.sand, t.navy, 0.25);
  ctx.fillRect(ax, ay, aw, ah);
  if (photo) {
    // Cadrage « cover », visages vers le haut (30 %)
    const s = Math.max(aw / photo.width, ah / photo.height);
    const iw = photo.width * s;
    const ih = photo.height * s;
    ctx.drawImage(photo, ax + (aw - iw) / 2, ay + (ah - ih) * 0.3, iw, ih);
    // Léger fondu vers le bleu nuit en bas, pour asseoir les prénoms
    const fade = ctx.createLinearGradient(0, ay + ah - 220, 0, ay + ah);
    fade.addColorStop(0, 'rgba(0,0,0,0)');
    fade.addColorStop(1, `${t.navy}cc`);
    ctx.fillStyle = fade;
    ctx.fillRect(ax, ay + ah - 220, aw, 220);
  }
  ctx.restore();
  // Seuil de l'arche
  ctx.fillStyle = t.terra;
  ctx.fillRect(ax - 40, ay + ah, aw + 80, 5);

  // Prénoms : « Cabrel & Carelle », esperluette en italique terre cuite
  const [a, b] = d.couple.split('&').map((s) => s.trim());
  let size = 124;
  const measure = () => {
    ctx.font = `400 ${size}px ${DISPLAY}`;
    const wa = ctx.measureText(a).width;
    const wb = b ? ctx.measureText(b).width : 0;
    ctx.font = `italic 400 ${size}px ${DISPLAY}`;
    const wamp = b ? ctx.measureText(' & ').width : 0;
    return { wa, wb, wamp, total: wa + wb + wamp };
  };
  let m = measure();
  while (m.total > W - 120 && size > 70) {
    size -= 4;
    m = measure();
  }
  const ny = ay + ah + 160;
  let x = (W - m.total) / 2;
  ctx.textAlign = 'left';
  ctx.fillStyle = t.ivory;
  ctx.font = `400 ${size}px ${DISPLAY}`;
  ctx.fillText(a, x, ny);
  x += m.wa;
  if (b) {
    ctx.fillStyle = t.terra;
    ctx.font = `italic 400 ${size}px ${DISPLAY}`;
    ctx.fillText(' & ', x, ny);
    x += m.wamp;
    ctx.fillStyle = t.ivory;
    ctx.font = `400 ${size}px ${DISPLAY}`;
    ctx.fillText(b, x, ny);
  }
  ctx.textAlign = 'center';

  // Compte à rebours
  const c = countdown(d.weddingDate);
  const cy = ny + 270;
  if (c && c.state === 'future') {
    const units = [
      c.months > 0 && { n: String(c.months), label: d.text.months(c.months) },
      { n: String(c.days), label: d.text.days(c.days) },
    ].filter(Boolean) as { n: string; label: string }[];
    const colW = 330;
    const startX = W / 2 - ((units.length - 1) * colW) / 2;
    units.forEach((u, i) => {
      const cx = startX + i * colW;
      ctx.fillStyle = t.ivory;
      ctx.font = `400 230px ${DISPLAY}`;
      ctx.fillText(u.n, cx, cy);
      ctx.fillStyle = t.sand;
      ctx.font = `600 32px ${BODY}`;
      spaced(ctx, u.label.toUpperCase(), cx, cy + 62, 8);
      if (i > 0) {
        ctx.fillStyle = t.terra;
        lozenge(ctx, cx - colW / 2, cy - 78, 14);
        ctx.fill();
      }
    });
    ctx.fillStyle = t.sand;
    ctx.font = `italic 400 54px ${DISPLAY}`;
    ctx.fillText(d.text.caption, W / 2, cy + 150);
  } else {
    ctx.fillStyle = t.ivory;
    ctx.font = `italic 400 120px ${DISPLAY}`;
    ctx.fillText(d.text.today, W / 2, cy - 20);
  }

  // Date et bande tissée
  const date = fmtLongDate(d.weddingDate, d.lang);
  if (date) {
    ctx.fillStyle = t.ivory;
    ctx.font = `600 30px ${BODY}`;
    spaced(ctx, date.toUpperCase(), W / 2, H - 130, 6);
  }
  weave(ctx, W / 2 - 260, H - 70, 520, 12, t.terra);

  return canvas;
}

/** Crée l'image et l'ouvre dans le partage du téléphone (WhatsApp → Statut), sinon la télécharge. */
export async function shareStatus(d: StatusData) {
  const canvas = await renderStatus(d);
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('export'))), 'image/jpeg', 0.9));
  const slug = d.couple
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  await saveFile(blob, `compte-a-rebours-${slug}.jpg`);
}
