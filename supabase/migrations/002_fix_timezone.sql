-- 002 : fuseau horaire de la date limite des réponses.
-- « Africa/Bafoussam » n'est pas un fuseau reconnu par Postgres : dès qu'une date limite est fixée,
-- submit_rsvp échouerait (« time zone not recognized ») et plus aucun invité ne pourrait répondre.
-- Le fuseau officiel du Cameroun (UTC+1, tout le pays, Bafoussam compris) est « Africa/Douala ».
-- Idempotent : peut être ré-exécuté sans risque.

create or replace function public.submit_rsvp(p_token text, p_answers jsonb) returns boolean
language plpgsql security definer set search_path = public as $$
declare v_inv public.invitations; v_deadline date; a jsonb; v_guest uuid; v_event uuid; v_status text;
begin
  select * into v_inv from public.invitations where token = p_token;
  if not found then raise exception 'INVITATION_NOT_FOUND'; end if;
  select rsvp_deadline into v_deadline from public.settings where id = 1;
  if v_deadline is not null and (now() at time zone 'Africa/Douala')::date > v_deadline then
    raise exception 'RSVP_CLOSED';
  end if;
  for a in select * from jsonb_array_elements(p_answers) loop
    v_status := coalesce(a ->> 'status', '');
    if v_status not in ('yes', 'no', 'remote') then continue; end if;
    begin
      v_guest := (a ->> 'guest_id')::uuid; v_event := (a ->> 'event_id')::uuid;
    exception when others then continue; end;
    if not exists (select 1 from public.guests where id = v_guest and invitation_id = v_inv.id) then continue; end if;
    if not exists (select 1 from public.invitation_events where invitation_id = v_inv.id and event_id = v_event) then continue; end if;
    if v_status = 'remote' and not exists (
      select 1 from public.events where id = v_event and coalesce(stream_url, '') <> ''
    ) then continue; end if;
    insert into public.rsvps (guest_id, event_id, status, responded_at)
    values (v_guest, v_event, v_status, now())
    on conflict (guest_id, event_id) do update set status = excluded.status, responded_at = now();
  end loop;
  insert into public.audit_log (actor, action, details)
  values (null, 'rsvp', jsonb_build_object('invitation', v_inv.id, 'household', v_inv.household_name));
  return true;
end $$;

grant execute on function public.submit_rsvp(text, jsonb) to anon, authenticated;
