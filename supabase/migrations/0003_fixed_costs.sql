-- Постоянные расходы в месяц (аренда, зарплата…): в прибыль идут по дням.
create table if not exists public.fixed_costs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  store_id uuid references public.stores (id) on delete cascade,
  category_id uuid not null references public.categories (id) on delete restrict,
  name text not null,
  amount bigint not null check (amount > 0),
  created_at timestamptz not null default now()
);
alter table public.fixed_costs enable row level security;
drop policy if exists own_rows on public.fixed_costs;
create policy own_rows on public.fixed_costs for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update, delete on public.fixed_costs to authenticated;
