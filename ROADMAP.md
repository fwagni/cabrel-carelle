# Pistes d'évolution

Idées classées par utilité pour le mariage de Cabrel & Carelle. Chaque ligne peut être donnée telle quelle à Claude Code.

## Avant l'envoi des invitations
- [ ] **Import CSV des invités** : importer une liste (foyer, nom, enfant, table, téléphone) depuis un fichier, avec aperçu et détection des doublons.
- [ ] **Aperçu des 4 modèles** côte à côte dans l'écran d'une invitation, sans ouvrir un nouvel onglet.
- [ ] **Plan de table** : écran listant les tables, les invités assignés et le nombre de places restantes (10 par table).
- [ ] **Date sur l'image de partage** : régénérer `public/og-image.jpg` avec la date une fois fixée (voir `scripts/og-image.html`).

## Pendant les réponses
- [ ] **Relances** : liste des foyers sans réponse avec un message de relance WhatsApp pré-rempli (FR/EN).
- [ ] **Commentaire libre** dans la réponse (allergies, besoin d'un transport, message aux mariés).
- [ ] **Tableau de bord par inviteur** pour l'administrateur.

## Le jour J
- [ ] **Mode kiosque** : grand affichage du nom et de la table de l'invité scanné.
- [ ] **Compteur en direct** des arrivées par moment de la journée.

## Après le mariage
- [ ] **Lien vers l'album photo** partagé ajouté aux remerciements.
- [ ] **Archivage** : export complet (CSV + JSON) avant de supprimer les données personnelles.

## Qualité
- [ ] Tests unitaires (Vitest) pour `lib/format.ts`, `lib/share.ts` et `lib/ics.ts`.
- [ ] ESLint + Prettier.
