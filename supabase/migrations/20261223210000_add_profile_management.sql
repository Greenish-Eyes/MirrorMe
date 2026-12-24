alter table public.users
add column if not exists active_profile_id uuid;

alter table public.users
drop constraint if exists users_active_profile_id_fkey;

alter table public.users
add constraint users_active_profile_id_fkey
foreign key (active_profile_id)
references public.person_profiles (id)
on delete set null;

create or replace function public.validate_active_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.active_profile_id is not null
    and not exists (
      select 1
      from public.person_profiles
      where id = new.active_profile_id
        and user_id = new.id
    )
  then
    raise exception 'Active profile must belong to the account';
  end if;

  return new;
end;
$$;

drop trigger if exists validate_active_profile_before_write
on public.users;

create trigger validate_active_profile_before_write
before insert or update of active_profile_id
on public.users
for each row execute function public.validate_active_profile();

insert into storage.buckets (id, name, public)
values ('profile-pictures', 'profile-pictures', false)
on conflict (id) do update
set name = excluded.name,
    public = excluded.public;

drop policy if exists "Users can upload own profile pictures"
on storage.objects;
create policy "Users can upload own profile pictures"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'profile-pictures'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "Users can view own profile pictures"
on storage.objects;
create policy "Users can view own profile pictures"
on storage.objects for select
to authenticated
using (
  bucket_id = 'profile-pictures'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "Users can update own profile pictures"
on storage.objects;
create policy "Users can update own profile pictures"
on storage.objects for update
to authenticated
using (
  bucket_id = 'profile-pictures'
  and (storage.foldername(name))[1] = (select auth.uid())::text
)
with check (
  bucket_id = 'profile-pictures'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "Users can delete own profile pictures"
on storage.objects;
create policy "Users can delete own profile pictures"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'profile-pictures'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
