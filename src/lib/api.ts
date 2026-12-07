/**
 * Accès léger à Supabase pour les pages publiques (invitation, accueil).
 *
 * Les invités ouvrent leur lien sur téléphone, souvent en 3G : on n'embarque pas
 * @supabase/supabase-js (authentification, temps réel…) pour deux simples appels.
 * Un `fetch` vers l'API REST de Supabase suffit, avec la clé publique (rôle anon).
 * L'espace organisateurs, lui, continue d'utiliser le client complet (lib/supabase.ts).
 */
import type { PublicInvitation, Settings } from './types';

const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.replace(/\/+$/, '');
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabaseConfigured = Boolean(url && key);

const headers = (extra: Record<string, string> = {}) => ({
  apikey: key || '',
  Authorization: `Bearer ${key || ''}`,
  'Content-Type': 'application/json',
  ...extra,
});

/** Appelle une fonction SQL exposée (security definer). Lève une Error avec le message de la base. */
export async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const res = await fetch(`${url}/rest/v1/rpc/${fn}`, { method: 'POST', headers: headers(), body: JSON.stringify(args) });
  const body = await res.text();
  const json = body ? JSON.parse(body) : null;
  if (!res.ok) throw new Error((json && json.message) || `HTTP ${res.status}`);
  return json as T;
}

/**
 * Demande lancée par index.html avant même le chargement du JavaScript (voir le script en ligne) :
 * la requête de l'invitation et le téléchargement de l'application se font en parallèle.
 */
declare global {
  interface Window {
    __invite?: { token: string; track: boolean; promise: Promise<unknown> };
  }
}

const pending = new Map<string, Promise<PublicInvitation | null>>();

/** L'invitation d'un jeton (null si le lien n'existe pas). Une seule requête par jeton, même en double rendu. */
export function getInvitation(token: string, track: boolean): Promise<PublicInvitation | null> {
  const id = `${token}:${track}`;
  let p = pending.get(id);
  if (!p) {
    const early = window.__invite;
    if (early && early.token === token && early.track === track) {
      window.__invite = undefined;
      p = early.promise.then(
        (v) => v as PublicInvitation | null,
        () => rpc<PublicInvitation | null>('get_invitation', { p_token: token, p_track: track }),
      );
    } else {
      p = rpc<PublicInvitation | null>('get_invitation', { p_token: token, p_track: track });
    }
    // En cas d'échec réseau, on autorise un nouvel essai.
    p.catch(() => pending.delete(id));
    pending.set(id, p);
  }
  return p;
}

/** Paramètres du mariage (lisibles par tous : noms, date, thème…). */
export async function getSettings(): Promise<Settings | null> {
  const res = await fetch(`${url}/rest/v1/settings?id=eq.1&select=*`, { headers: headers() });
  if (!res.ok) return null;
  const rows = (await res.json()) as Settings[];
  return rows[0] || null;
}
