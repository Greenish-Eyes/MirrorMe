create table public.users (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique
);

create table public.person_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  name text not null,
  height text,
  measurements jsonb not null default '{}'::jsonb
);

create table public.profile_photos (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.person_profiles (id) on delete cascade,
  photo_url text not null,
  type text not null
);

create table public.brands (
  id uuid primary key default gen_random_uuid(),
  name text not null unique
);

create table public.wardrobe_items (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.person_profiles (id) on delete cascade,
  name text not null,
  brand_id uuid references public.brands (id) on delete set null,
  category text not null,
  size text
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id) on delete restrict,
  name text not null,
  product_url text,
  image_url text
);

create table public.size_charts (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id) on delete restrict,
  product_id uuid not null references public.products (id) on delete cascade,
  size text not null,
  measurements jsonb not null default '{}'::jsonb,
  constraint size_charts_brand_product_size_key
    unique (brand_id, product_id, size)
);

create table public.wishlist_items (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.person_profiles (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  selected_size text
);

create table public.outfits (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.person_profiles (id) on delete cascade,
  name text not null,
  occasion text
);

create table public.outfit_items (
  outfit_id uuid not null references public.outfits (id) on delete cascade,
  wardrobe_item_id uuid not null references public.wardrobe_items (id) on delete cascade,
  primary key (outfit_id, wardrobe_item_id)
);

create table public.tryon_results (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.person_profiles (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  result_url text not null,
  status text not null default 'pending'
);

create table public.hairstyle_results (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.person_profiles (id) on delete cascade,
  outfit_id uuid not null references public.outfits (id) on delete cascade,
  hairstyle_image_url text not null
);

create index person_profiles_user_id_idx on public.person_profiles (user_id);
create index profile_photos_profile_id_idx on public.profile_photos (profile_id);
create index wardrobe_items_profile_id_idx on public.wardrobe_items (profile_id);
create index wardrobe_items_brand_id_idx on public.wardrobe_items (brand_id);
create index products_brand_id_idx on public.products (brand_id);
create index size_charts_brand_id_idx on public.size_charts (brand_id);
create index size_charts_product_id_idx on public.size_charts (product_id);
create index wishlist_items_profile_id_idx on public.wishlist_items (profile_id);
create index wishlist_items_product_id_idx on public.wishlist_items (product_id);
create index outfits_profile_id_idx on public.outfits (profile_id);
create index outfit_items_wardrobe_item_id_idx on public.outfit_items (wardrobe_item_id);
create index tryon_results_profile_id_idx on public.tryon_results (profile_id);
create index tryon_results_product_id_idx on public.tryon_results (product_id);
create index hairstyle_results_profile_id_idx on public.hairstyle_results (profile_id);
create index hairstyle_results_outfit_id_idx on public.hairstyle_results (outfit_id);

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.users (id, email)
  values (new.id, new.email)
  on conflict (id) do update
  set email = excluded.email;

  return new;
end;
$$;

create trigger on_auth_user_created
after insert or update of email on auth.users
for each row execute function public.handle_new_auth_user();

alter table public.users enable row level security;
alter table public.person_profiles enable row level security;
alter table public.profile_photos enable row level security;
alter table public.wardrobe_items enable row level security;
alter table public.wishlist_items enable row level security;
alter table public.outfits enable row level security;
alter table public.outfit_items enable row level security;
alter table public.tryon_results enable row level security;
alter table public.hairstyle_results enable row level security;

create policy "Users can view their own row"
on public.users for select
to authenticated
using ((select auth.uid()) = id);

create policy "Users can update their own row"
on public.users for update
to authenticated
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);

create policy "Users can manage their profiles"
on public.person_profiles for all
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Users can manage their profile photos"
on public.profile_photos for all
to authenticated
using (
  exists (
    select 1
    from public.person_profiles
    where person_profiles.id = profile_photos.profile_id
      and person_profiles.user_id = (select auth.uid())
  )
)
with check (
  exists (
    select 1
    from public.person_profiles
    where person_profiles.id = profile_photos.profile_id
      and person_profiles.user_id = (select auth.uid())
  )
);

create policy "Users can manage their wardrobe"
on public.wardrobe_items for all
to authenticated
using (
  exists (
    select 1
    from public.person_profiles
    where person_profiles.id = wardrobe_items.profile_id
      and person_profiles.user_id = (select auth.uid())
  )
)
with check (
  exists (
    select 1
    from public.person_profiles
    where person_profiles.id = wardrobe_items.profile_id
      and person_profiles.user_id = (select auth.uid())
  )
);

create policy "Users can manage their wishlist"
on public.wishlist_items for all
to authenticated
using (
  exists (
    select 1
    from public.person_profiles
    where person_profiles.id = wishlist_items.profile_id
      and person_profiles.user_id = (select auth.uid())
  )
)
with check (
  exists (
    select 1
    from public.person_profiles
    where person_profiles.id = wishlist_items.profile_id
      and person_profiles.user_id = (select auth.uid())
  )
);

create policy "Users can manage their outfits"
on public.outfits for all
to authenticated
using (
  exists (
    select 1
    from public.person_profiles
    where person_profiles.id = outfits.profile_id
      and person_profiles.user_id = (select auth.uid())
  )
)
with check (
  exists (
    select 1
    from public.person_profiles
    where person_profiles.id = outfits.profile_id
      and person_profiles.user_id = (select auth.uid())
  )
);

create policy "Users can manage their outfit items"
on public.outfit_items for all
to authenticated
using (
  exists (
    select 1
    from public.outfits
    join public.person_profiles on person_profiles.id = outfits.profile_id
    where outfits.id = outfit_items.outfit_id
      and person_profiles.user_id = (select auth.uid())
  )
)
with check (
  exists (
    select 1
    from public.outfits
    join public.person_profiles on person_profiles.id = outfits.profile_id
    where outfits.id = outfit_items.outfit_id
      and person_profiles.user_id = (select auth.uid())
  )
);

create policy "Users can manage their try-on results"
on public.tryon_results for all
to authenticated
using (
  exists (
    select 1
    from public.person_profiles
    where person_profiles.id = tryon_results.profile_id
      and person_profiles.user_id = (select auth.uid())
  )
)
with check (
  exists (
    select 1
    from public.person_profiles
    where person_profiles.id = tryon_results.profile_id
      and person_profiles.user_id = (select auth.uid())
  )
);

create policy "Users can manage their hairstyle results"
on public.hairstyle_results for all
to authenticated
using (
  exists (
    select 1
    from public.person_profiles
    where person_profiles.id = hairstyle_results.profile_id
      and person_profiles.user_id = (select auth.uid())
  )
)
with check (
  exists (
    select 1
    from public.person_profiles
    where person_profiles.id = hairstyle_results.profile_id
      and person_profiles.user_id = (select auth.uid())
  )
);

alter table public.brands enable row level security;
alter table public.products enable row level security;
alter table public.size_charts enable row level security;

create policy "Authenticated users can read brands"
on public.brands for select
to authenticated
using (true);

create policy "Authenticated users can read products"
on public.products for select
to authenticated
using (true);

create policy "Authenticated users can read size charts"
on public.size_charts for select
to authenticated
using (true);
