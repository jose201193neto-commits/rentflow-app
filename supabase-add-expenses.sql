-- Tabela de despesas
create table expenses (
  id uuid default gen_random_uuid() primary key,
  landlord_id uuid references profiles(id) on delete cascade,
  description text not null,
  amount numeric(10,2) not null,
  category text default 'Other',
  date date default now(),
  created_at timestamp with time zone default now()
);

alter table expenses enable row level security;
create policy "Landlords manage own expenses" on expenses for all using (auth.uid() = landlord_id);
