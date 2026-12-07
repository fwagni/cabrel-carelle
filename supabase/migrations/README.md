# Migrations de la base

`../schema.sql` correspond à la migration **001** : il contient tout le schéma (y compris les évolutions faites pour l'application de Fredoly & Rose). Une fois exécuté, ne le modifiez plus.

Chaque évolution de la base se fait dans un nouveau fichier `NNN_description.sql` (002, 003…), écrit de façon idempotente, puis exécuté **une fois** dans Supabase > SQL Editor.

| Migration | Description | Appliquée le |
| --- | --- | --- |
| 001 | Schéma complet (`schema.sql`) | |
| 002 | Fuseau horaire de la date limite des réponses (`002_fix_timezone.sql`) | |
