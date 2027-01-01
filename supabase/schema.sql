-- تبارك - إعدادات لوحة التحكم وربط Supabase
-- شغّل هذا الملف مرة واحدة من SQL Editor في مشروع Supabase

create table if not exists public.site_settings (
  id integer primary key check (id = 1),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.site_assets (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  path text not null unique,
  url text not null,
  mime_type text,
  size bigint,
  created_at timestamptz not null default now()
);

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  type text not null default 'trial',
  name text,
  phone text,
  email text,
  activity text,
  address text,
  location text,
  plan text,
  created_at timestamptz not null default now()
);

alter table public.site_settings enable row level security;
alter table public.site_assets enable row level security;
alter table public.leads enable row level security;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'site-assets',
  'site-assets',
  true,
  5242880,
  array['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/svg+xml']
)
on conflict (id) do update
set public = true, file_size_limit = 5242880;

drop policy if exists "Public read site-assets" on storage.objects;
create policy "Public read site-assets"
  on storage.objects for select to public
  using (bucket_id = 'site-assets');

insert into public.site_settings (id, data)
values (1, '{}'::jsonb)
on conflict (id) do nothing;
