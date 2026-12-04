-- Exemple de programme pour Cabrel & Carelle : à ADAPTER avant exécution (date, heures, lieux).
-- Les heures sont celles de Bafoussam (UTC+1). Vous pouvez aussi tout créer depuis l'écran « Programme ».
-- Remplacez 2027-MM-JJ par la date du mariage, puis exécutez ce fichier après schema.sql.

-- update public.settings set wedding_date = '2027-MM-JJ', rsvp_deadline = '2027-MM-JJ' where id = 1;

-- insert into public.events (title_fr, title_en, starts_at, ends_at, venue_name, address, map_url, notes_fr, notes_en, sort_order) values
-- ('Cérémonie civile', 'Civil ceremony', '2027-MM-JJ 10:00+01', '2027-MM-JJ 11:00+01',
--  'Nom du lieu', 'Adresse, Bafoussam', 'https://www.google.com/maps/search/?api=1&query=Bafoussam',
--  'Merci d''arriver 30 minutes avant.', 'Please arrive 30 minutes early.', 1),
-- ('Soirée de mariage', 'Wedding reception', '2027-MM-JJ 18:30+01', '2027-MM-JJ 23:00+01',
--  'Nom du lieu', 'Adresse, Bafoussam', 'https://www.google.com/maps/search/?api=1&query=Bafoussam',
--  'Votre numéro de table figure sur votre invitation.', 'Your table number is shown on your invitation.', 2);
