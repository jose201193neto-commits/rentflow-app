-- RentFlow — Supabase Schema
-- Corre este SQL no Supabase SQL Editor

-- Tabela de perfis dos landlords
create table profiles (
  id uuid references auth.users on delete cascade primary key,
  full_name text,
  phone text,
  created_at timestamp with time zone default now()
);

-- Tabela de propriedades/quartos
create table rooms (
  id uuid default gen_random_uuid() primary key,
  landlord_id uuid references profiles(id) on delete cascade,
  title text not null,
  description text,
  price integer not null,
  room_type text default 'Double', -- Single, Double, En-suite, Studio
  area text,
  bills_included boolean default false,
  available_from date default now(),
  published boolean default false,
  photo_url text,
  enquiries integer default 0,
  views integer default 0,
  created_at timestamp with time zone default now()
);

-- Tabela de inquilinos
create table tenants (
  id uuid default gen_random_uuid() primary key,
  landlord_id uuid references profiles(id) on delete cascade,
  room_id uuid references rooms(id),
  full_name text not null,
  email text,
  phone text,
  rent_amount integer not null,
  rent_due_day integer default 1,
  payment_status text default 'pending', -- paid, pending, overdue
  move_in_date date,
  created_at timestamp with time zone default now()
);

-- Tabela de documentos
create table documents (
  id uuid default gen_random_uuid() primary key,
  tenant_id uuid references tenants(id) on delete cascade,
  landlord_id uuid references profiles(id) on delete cascade,
  name text not null,
  file_url text,
  doc_type text default 'PDF',
  created_at timestamp with time zone default now()
);

-- Row Level Security (RLS) — cada landlord só vê os seus dados
alter table profiles enable row level security;
alter table rooms enable row level security;
alter table tenants enable row level security;
alter table documents enable row level security;

-- Políticas
create policy "Users can view own profile" on profiles for all using (auth.uid() = id);
create policy "Landlords manage own rooms" on rooms for all using (auth.uid() = landlord_id);
create policy "Landlords manage own tenants" on tenants for all using (auth.uid() = landlord_id);
create policy "Landlords manage own documents" on documents for all using (auth.uid() = landlord_id);

-- Marketplace público — qualquer pessoa vê quartos publicados
create policy "Anyone can view published rooms" on rooms for select using (published = true);

-- Auto-criar perfil quando user se regista
create or replace function handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data->>'full_name');
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure handle_new_user();
