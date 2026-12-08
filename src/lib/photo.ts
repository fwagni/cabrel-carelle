/**
 * Photo du couple affichée dans l'invitation (sous l'affiche sur téléphone, en colonne fixe sur grand écran).
 *
 * Les fichiers sont dans public/photos, en trois largeurs et trois formats : le navigateur choisit
 * le plus léger qu'il sait lire (AVIF ≈ 30 Ko sur téléphone, sinon WebP, sinon JPEG).
 * Pour changer de photo : remplacez les fichiers en gardant les mêmes noms (procédure dans le README),
 * mettez à jour width/height et `blur`. Pour retirer la photo : `export const COUPLE_PHOTO = null;`.
 */
export interface CouplePhoto {
  avif: string;
  webp: string;
  jpg: string;
  width: number;
  height: number;
  /** Cadrage dans l'arche (object-position) : garder les visages dans la partie haute. */
  focus: string;
  /** Version dessinée dans l'image de statut WhatsApp (1080 × 1920). */
  canvas: string;
  /** Aperçu flou de 12 × 16 px affiché pendant le chargement (≈ 130 octets). */
  blur: string;
}

const set = (ext: string) =>
  [480, 720, 954].map((w) => `/photos/couple-${w}.${ext} ${w}w`).join(", ");

export const COUPLE_PHOTO: CouplePhoto | null = {
  avif: set("avif"),
  webp: set("webp"),
  jpg: "/photos/couple-720.jpg",
  width: 954,
  height: 1280,
  focus: "50% 30%",
    canvas: '/photos/couple-954.webp',
  blur: "data:image/webp;base64,UklGRn4AAABXRUJQVlA4IHIAAAAQAgCdASoMABAAA4BaJagCdAEWzKJ91lRAAP5gKal2c3Kq4V07PHdBTU005tiafnO2ZbBu8QDOIl51gW+NJZmwAngWR843Y269vtQ/kznaKnzHGDXWm26K4Bzo+SaQcGJX/tgjppgOgB7vRLSpC+jhuAA=",
};

/** Largeur affichée, pour que le navigateur télécharge la bonne taille (voir .portrait dans invitation.css). */
export const PHOTO_SIZES =
  "(min-width: 1024px) min(40vw, 560px), (min-width: 760px) 400px, min(calc(82vw - 1rem), 400px)";
