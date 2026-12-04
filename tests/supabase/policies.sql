-- Only for a fresh, disposable local Supabase test database.
create table public.rpg_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  state jsonb not null check (jsonb_typeof(state) = 'object'),
  updated_at timestamptz not null default now()
);
alter table public.rpg_state enable row level security;
revoke all on public.rpg_state from public, anon, authenticated;
grant select, insert, update on public.rpg_state to authenticated;
create policy rpg_fixture_state_read on public.rpg_state for select to authenticated
  using ((select auth.uid()) = user_id);
create policy rpg_fixture_state_insert on public.rpg_state for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy rpg_fixture_state_update on public.rpg_state for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

insert into storage.buckets (id, name, public) values ('rpg-assets','rpg-assets',false);
create policy rpg_fixture_asset_read on storage.objects for select to authenticated
  using (bucket_id = 'rpg-assets' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy rpg_fixture_asset_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'rpg-assets' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy rpg_fixture_asset_update on storage.objects for update to authenticated
  using (bucket_id = 'rpg-assets' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'rpg-assets' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy rpg_fixture_asset_delete on storage.objects for delete to authenticated
  using (bucket_id = 'rpg-assets' and (storage.foldername(name))[1] = (select auth.uid())::text);
