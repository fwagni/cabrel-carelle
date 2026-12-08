/**
 * Carte d'invitation imprimable de Cabrel & Carelle, dessinée sur un canvas puis exportée en image (JPEG) ou en PDF.
 * Format A5 portrait (148 × 210 mm) à 300 dpi. Composition : l'arche avec la date en haut à gauche,
 * les destinataires à côté, les prénoms posés sur le seuil, le programme, puis un talon détachable
 * (pointillés et encoches) qui porte le QR code. Aucune dépendance : le PDF est écrit à la main.
 * Ce module est chargé à la demande (import dynamique) pour ne pas alourdir l'invitation.
 */
import i18n from '../i18n';
import { dateParts, eventTitle, fmtLongDate, fmtTime } from './format';
import { DEFAULT_THEME } from './theme';
import type { EventItem, Lang, TemplateId, Theme } from './types';

export const CARD_MM = { w: 148, h: 210 };
const DPI = 300;
const W = Math.round((CARD_MM.w / 25.4) * DPI); // 1748
const H = Math.round((CARD_MM.h / 25.4) * DPI); // 2480
const M = 130; // marge

export interface CardData {
  lang: Lang;
  template: TemplateId;
  theme: Theme | null;
  couple: string;
  weddingDate: string | null;
  rsvpDeadline: string | null;
  /** « M. Paul Ngo et Mme Marie Ngo » ou le nom affiché de l'invitation. */
  invitees: string;
  /** Nombre de personnes sur l'invitation. */
  admit: number;
  events: EventItem[];
  url: string;
}

interface Palette {
  paper: string;
  ink: string;
  soft: string;
  accent: string;
  arch: string | null;
  archInk: string;
  stub: string;
  stubInk: string;
}

export const DISPLAY = '"Instrument Serif", "Iowan Old Style", Georgia, serif';
export const BODY = '"Figtree Variable", "Figtree", "Segoe UI", system-ui, sans-serif';

export function mix(a: string, b: string, t: number) {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return `rgb(${x.map((v, i) => Math.round(v * t + y[i] * (1 - t))).join(',')})`;
}

function palette(tpl: TemplateId, t: Theme): Palette {
  const stubLight = mix(t.sand, t.ivory, 0.45);
  switch (tpl) {
    case 'indigo':
      return { paper: t.navy, ink: t.ivory, soft: t.sand, accent: mix(t.terra, t.sand, 0.7), arch: t.terra, archInk: t.ivory, stub: stubLight, stubInk: t.navy };
    case 'argile':
      return { paper: mix(t.sand, t.ivory, 0.6), ink: t.navy, soft: t.marine, accent: t.terra, arch: t.marine, archInk: t.ivory, stub: t.ivory, stubInk: t.navy };
    case 'lin':
      return { paper: '#fffdf9', ink: t.navy, soft: t.marine, accent: t.terra, arch: null, archInk: t.terra, stub: mix(t.sand, '#fffdf9', 0.3), stubInk: t.navy };
    default:
      return { paper: t.ivory, ink: t.navy, soft: t.marine, accent: t.terra, arch: t.terra, archInk: t.ivory, stub: stubLight, stubInk: t.navy };
  }
}

export async function loadFonts() {
  if (!document.fonts?.load) return;
  await Promise.all(
    ['400 100px "Instrument Serif"', 'italic 400 100px "Instrument Serif"', '400 40px "Figtree Variable"', '600 40px "Figtree Variable"'].map((f) =>
      document.fonts.load(f).catch(() => undefined),
    ),
  );
}

/** Rectangle arrondi (repli en rectangle simple sur les navigateurs sans roundRect, ex. iOS 15). */
function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
}

/** Découpe un texte en lignes qui tiennent dans maxW. */
function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width <= maxW || !line) line = test;
    else {
      lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** Chemin de l'arche : demi-cercle en haut, côtés droits. */
export function archPath(x: number, y: number, w: number, h: number) {
  const r = w / 2;
  const p = new Path2D();
  p.moveTo(x, y + h);
  p.lineTo(x, y + r);
  p.arc(x + r, y + r, r, Math.PI, 0);
  p.lineTo(x + w, y + h);
  p.closePath();
  return p;
}

/** Bande tissée : losanges pleins et creux sur un fil. */
export function weave(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, size: number, color: string) {
  const step = size * 3.4;
  const n = Math.max(3, Math.floor(width / step));
  const start = x + (width - n * step) / 2 + step / 2;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = size * 0.14;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + width, y);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.lineWidth = size * 0.2;
  for (let i = 0; i < n; i++) {
    const cx = start + i * step;
    ctx.beginPath();
    ctx.moveTo(cx, y - size);
    ctx.lineTo(cx + size, y);
    ctx.lineTo(cx, y + size);
    ctx.lineTo(cx - size, y);
    ctx.closePath();
    if (i % 2) ctx.stroke();
    else ctx.fill();
  }
  ctx.restore();
}

/**
 * Bloc central (prénoms, invitation, programme). Dessine (draw = true) ou mesure seulement, à l'échelle k.
 * Renvoie la hauteur occupée, pour réduire l'échelle si le contenu est long.
 */
function body(ctx: CanvasRenderingContext2D, d: CardData, p: Palette, k: number, top: number, draw: boolean) {
  const t = i18n.getFixedT(d.lang);
  const maxW = W - 2 * M;
  let y = top;
  ctx.textAlign = 'left';
  const text = (s: string, font: string, color: string, lh: number, x = M, max = maxW) => {
    ctx.font = font;
    ctx.fillStyle = color;
    for (const l of wrap(ctx, s, max)) {
      y += lh;
      if (draw) ctx.fillText(l, x, y);
    }
  };

  // Les prénoms, la seconde ligne décalée comme sur l'invitation en ligne.
  const [a, b] = d.couple.split('&').map((s) => s.trim());
  const second = b ? `& ${b}` : '';
  let size = 230 * k;
  ctx.font = `400 ${size}px ${DISPLAY}`;
  const indent = b ? size * 0.9 : 0;
  const widest = Math.max(ctx.measureText(a).width, ctx.measureText(second).width + indent);
  if (widest > maxW) size *= maxW / widest;
  const ind = b ? size * 0.9 : 0;
  y += size * 0.95;
  if (draw) {
    ctx.font = `400 ${size}px ${DISPLAY}`;
    ctx.fillStyle = p.ink;
    ctx.fillText(a, M, y);
  }
  if (b) {
    y += size * 0.95;
    if (draw) {
      ctx.font = `italic 400 ${size}px ${DISPLAY}`;
      ctx.fillStyle = p.accent;
      ctx.fillText('&', M + ind, y);
      const ampW = ctx.measureText('& ').width;
      ctx.font = `400 ${size}px ${DISPLAY}`;
      ctx.fillStyle = p.ink;
      ctx.fillText(b, M + ind + ampW, y);
    }
  }
  y += 30 * k;
  text(t('hero.invite'), `400 ${48 * k}px ${BODY}`, p.ink, 62 * k);
  y += 70 * k;

  // Le programme : heure en chiffres, filet, titre ; lieu dessous.
  for (const e of d.events) {
    const time = fmtTime(e.starts_at, d.lang);
    y += 84 * k;
    if (draw) {
      ctx.font = `400 ${84 * k}px ${DISPLAY}`;
      ctx.fillStyle = p.accent;
      ctx.fillText(time, M, y);
      const tw = ctx.measureText(time).width;
      ctx.strokeStyle = p.soft;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(M + tw + 30 * k, y - 26 * k);
      ctx.lineTo(W - M, y - 26 * k);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    y += 6 * k;
    text(eventTitle(e, d.lang), `400 ${62 * k}px ${DISPLAY}`, p.ink, 70 * k);
    const place = [e.venue_name, e.address].filter(Boolean).join(' · ');
    if (place) text(place, `400 ${38 * k}px ${BODY}`, p.soft, 50 * k);
    y += 24 * k;
  }
  return y - top;
}

/** Dessine la carte complète. `qr` : canvas du QR code (lien personnel de l'invitation). */
export async function renderCard(d: CardData, qr: HTMLCanvasElement) {
  await loadFonts();
  const theme = { ...DEFAULT_THEME, ...(d.theme || {}) };
  const p = palette(d.template, theme);
  const t = i18n.getFixedT(d.lang);
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  ctx.textBaseline = 'alphabetic';

  ctx.fillStyle = p.paper;
  ctx.fillRect(0, 0, W, H);

  // --- L'arche et sa date (en haut à gauche) ---
  const archW = 640;
  const archH = 800;
  const archY = M;
  const arch = archPath(M, archY, archW, archH);
  if (p.arch) {
    ctx.fillStyle = p.arch;
    ctx.fill(arch);
  } else {
    ctx.strokeStyle = p.accent;
    ctx.lineWidth = 6;
    ctx.stroke(arch);
  }
  ctx.textAlign = 'center';
  const cx = M + archW / 2;
  const parts = dateParts(d.weddingDate, d.lang);
  ctx.fillStyle = p.archInk;
  if (parts) {
    ctx.font = `italic 400 76px ${DISPLAY}`;
    ctx.fillText(parts.weekday, cx, archY + 300);
    ctx.font = `400 320px ${DISPLAY}`;
    ctx.fillText(parts.day, cx, archY + 625);
    ctx.font = `600 46px ${BODY}`;
    ctx.fillText(`${parts.month} ${parts.year}`, cx, archY + 705);
  } else {
    const [a, b] = d.couple.split('&').map((s) => s.trim());
    ctx.font = `italic 400 220px ${DISPLAY}`;
    ctx.fillText(`${a?.[0] ?? ''}&${b?.[0] ?? ''}`, cx, archY + 560);
  }
  weave(ctx, M + 90, archY + archH - 40, archW - 180, 12, p.archInk);

  // --- Les destinataires, à droite de l'arche, en bas ---
  ctx.textAlign = 'left';
  const sideX = M + archW + 70;
  const sideW = W - M - sideX;
  ctx.font = `600 38px ${BODY}`;
  const forLines = wrap(ctx, t('ticket.for'), sideW);
  ctx.font = `italic 400 70px ${DISPLAY}`;
  let nameLines = wrap(ctx, d.invitees, sideW);
  let nameSize = 70;
  while (nameLines.length > 5 && nameSize > 44) {
    nameSize -= 6;
    ctx.font = `italic 400 ${nameSize}px ${DISPLAY}`;
    nameLines = wrap(ctx, d.invitees, sideW);
  }
  let sy = archY + archH - nameLines.length * nameSize * 1.08 - forLines.length * 50 - 20;
  ctx.font = `600 38px ${BODY}`;
  ctx.fillStyle = p.accent;
  for (const l of forLines) {
    sy += 50;
    ctx.fillText(l, sideX, sy);
  }
  sy += 14;
  ctx.font = `italic 400 ${nameSize}px ${DISPLAY}`;
  ctx.fillStyle = p.ink;
  for (const l of nameLines) {
    sy += nameSize * 1.08;
    ctx.fillText(l, sideX, sy);
  }

  // --- Le seuil : un trait sur lequel l'arche est posée ---
  const floorY = archY + archH;
  ctx.fillStyle = p.ink;
  ctx.fillRect(M, floorY, W - 2 * M, 5);

  // --- Le talon (bas de carte) ---
  const stubH = 520;
  const stubTop = H - stubH;
  ctx.fillStyle = p.stub;
  ctx.fillRect(0, stubTop, W, stubH);
  // Encoches rondes sur les bords et pointillés de découpe.
  // (dessinées en blanc : un JPEG n'a pas de transparence, et le blanc se confond avec le papier d'impression)
  ctx.fillStyle = '#ffffff';
  for (const x of [0, W]) {
    ctx.beginPath();
    ctx.arc(x, stubTop, 46, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = p.stubInk;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 4;
  ctx.setLineDash([22, 16]);
  ctx.beginPath();
  ctx.moveTo(80, stubTop);
  ctx.lineTo(W - 80, stubTop);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;

  const qrSize = 300;
  const qrX = M;
  const qrY = stubTop + (stubH - qrSize) / 2 - 10;
  ctx.fillStyle = '#ffffff';
  roundRect(ctx, qrX - 18, qrY - 18, qrSize + 36, qrSize + 36, 16);
  ctx.fill();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(qr, qrX, qrY, qrSize, qrSize);
  ctx.imageSmoothingEnabled = true;

  const tx = qrX + qrSize + 80;
  const tw = W - M - tx;
  let ty = qrY + 20;
  const line = (s: string, font: string, color: string, lh: number, alpha = 1) => {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.globalAlpha = alpha;
    for (const l of wrap(ctx, s, tw)) {
      ty += lh;
      ctx.fillText(l, tx, ty);
    }
    ctx.globalAlpha = 1;
  };
  line(t('ticket.admit', { count: d.admit }), `400 76px ${DISPLAY}`, p.stubInk, 80);
  ty += 16;
  line(t('card.qr'), `600 36px ${BODY}`, theme.terra, 48);
  if (d.rsvpDeadline) {
    ty += 6;
    line(t('rsvp.deadline', { date: fmtLongDate(d.rsvpDeadline, d.lang) }), `400 34px ${BODY}`, p.stubInk, 46, 0.8);
  }
  weave(ctx, M, H - 70, W - 2 * M, 11, theme.terra);

  // --- Bloc central : on réduit l'échelle jusqu'à ce qu'il tienne ---
  const areaTop = floorY + 40;
  const areaH = stubTop - 70 - areaTop;
  let k = 1;
  let h = body(ctx, d, p, k, 0, false);
  while (h > areaH && k > 0.5) {
    k -= 0.05;
    h = body(ctx, d, p, k, 0, false);
  }
  body(ctx, d, p, k, areaTop, true);
  return canvas;
}

const toJpeg = (c: HTMLCanvasElement) =>
  new Promise<Blob>((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error('export'))), 'image/jpeg', 0.92));

export const cardToImage = toJpeg;

/** PDF d'une page au format de la carte, contenant l'image JPEG (filtre DCTDecode, sans réencodage). */
export async function cardToPdf(canvas: HTMLCanvasElement) {
  const jpeg = new Uint8Array(await (await toJpeg(canvas)).arrayBuffer());
  const pw = ((CARD_MM.w / 25.4) * 72).toFixed(2);
  const ph = ((CARD_MM.h / 25.4) * 72).toFixed(2);
  const enc = new TextEncoder();
  const parts: Uint8Array[] = [];
  const offsets: number[] = [];
  let len = 0;
  const push = (d: string | Uint8Array) => {
    const b = typeof d === 'string' ? enc.encode(d) : d;
    parts.push(b);
    len += b.length;
  };
  const obj = (n: number, ...body: (string | Uint8Array)[]) => {
    offsets[n] = len;
    push(`${n} 0 obj\n`);
    body.forEach(push);
    push('\nendobj\n');
  };
  const content = `q ${pw} 0 0 ${ph} 0 0 cm /Im0 Do Q`;
  push('%PDF-1.4\n%âãÏÓ\n');
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  obj(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`);
  obj(
    4,
    `<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`,
    jpeg,
    '\nendstream',
  );
  obj(5, `<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
  const xref = len;
  push(
    `xref\n0 6\n0000000000 65535 f \n${offsets
      .slice(1)
      .map((o) => `${String(o).padStart(10, '0')} 00000 n \n`)
      .join('')}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`,
  );
  return new Blob(parts as BlobPart[], { type: 'application/pdf' });
}

/** Enregistre un fichier : partage natif sur téléphone pour une image (→ Photos), sinon téléchargement. */
export async function saveFile(blob: Blob, filename: string) {
  const file = new File([blob], filename, { type: blob.type });
  if (blob.type.startsWith('image/') && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
