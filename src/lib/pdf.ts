/**
 * Export d'une liste en PDF (A4), aux couleurs du mariage.
 * jsPDF est chargé seulement au clic : les invités ne le téléchargent jamais,
 * et l'espace organisateurs reste léger au premier chargement.
 */
import { DEFAULT_THEME } from './theme';

type Cell = string | number | null | undefined;

const rgb = (hex: string): [number, number, number] => {
  const h = hex.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
};

/**
 * Les polices intégrées de jsPDF ne connaissent que l'alphabet latin courant (accents français compris).
 * On remplace les quelques signes typographiques qu'elles ne savent pas afficher.
 */
const clean = (v: Cell) =>
  String(v ?? '')
    .replace(/[’‘]/g, "'")
    .replace(/[“”«»]/g, '"')
    .replace(/[–—]/g, '-')
    .replace(/ | /g, ' ');

export async function downloadPdf(options: {
  filename: string;
  title: string;
  subtitle?: string;
  /** Première ligne = en-têtes de colonnes, comme pour downloadCsv. */
  rows: Cell[][];
  /** Colonne (index) imprimée avec une case à cocher quand elle est vide : pointage à la main. */
  checkColumn?: number;
}) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
  const [head, ...body] = options.rows;
  // Beaucoup de colonnes (un par moment de la journée) : page à l'italienne.
  const doc = new jsPDF({ orientation: head.length > 7 ? 'landscape' : 'portrait', unit: 'mm', format: 'a4' });
  const navy = rgb(DEFAULT_THEME.navy);
  const terra = rgb(DEFAULT_THEME.terra);
  const ivory = rgb(DEFAULT_THEME.ivory);
  const pageW = doc.internal.pageSize.getWidth();

  doc.setFont('times', 'italic');
  doc.setFontSize(20);
  doc.setTextColor(...navy);
  doc.text(clean(options.title), 14, 18);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(90, 90, 90);
  const stamp = new Date().toLocaleString('fr-FR', { timeZone: 'Africa/Douala', dateStyle: 'long', timeStyle: 'short' });
  doc.text(clean(`${options.subtitle ? `${options.subtitle} · ` : ''}Édité le ${stamp}`), 14, 24);
  doc.setDrawColor(...terra);
  doc.setLineWidth(0.6);
  doc.line(14, 27, pageW - 14, 27);

  const check = options.checkColumn;
  autoTable(doc, {
    startY: 31,
    head: [head.map(clean)],
    body: body.map((r) => r.map(clean)),
    margin: { left: 14, right: 14, bottom: 16 },
    styles: { font: 'helvetica', fontSize: 9, cellPadding: 2, textColor: navy, lineColor: [225, 214, 200], lineWidth: 0.1 },
    headStyles: { fillColor: navy, textColor: ivory, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [250, 246, 240] },
    columnStyles: check === undefined ? {} : { [check]: { cellWidth: 30 } },
    // Case vide à cocher à la main si la personne n'est pas encore arrivée.
    didDrawCell: (data) => {
      if (check === undefined || data.section !== 'body' || data.column.index !== check) return;
      if (String(data.cell.raw || '').trim()) return;
      const s = 3.6;
      doc.setDrawColor(...navy);
      doc.setLineWidth(0.3);
      doc.rect(data.cell.x + 2, data.cell.y + (data.cell.height - s) / 2, s, s);
    },
    didDrawPage: () => {
      const pageH = doc.internal.pageSize.getHeight();
      doc.setFontSize(8);
      doc.setTextColor(130, 130, 130);
      doc.text(`Page ${doc.getCurrentPageInfo().pageNumber}`, pageW - 14, pageH - 8, { align: 'right' });
    },
  });

  doc.save(options.filename);
}
