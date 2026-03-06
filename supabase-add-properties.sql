-- Adicionar tabela de propriedades (casas)
create table properties (
  id uuid default gen_random_uuid() primary key,
  landlord_id uuid references profiles(id) on delete cascade,
  address text not null,
  city text default 'London',
  postcode text,
  total_rooms integer default 1,
  property_type text default 'House', -- House, Flat, HMO
  description text,
  created_at timestamp with time zone default now()
);

-- Adicionar property_id à tabela rooms
alter table rooms add column property_id uuid references properties(id) on delete set null;

-- RLS para properties
alter table properties enable row level security;
create policy "Landlords manage own properties" on properties for all using (auth.uid() = landlord_id);
