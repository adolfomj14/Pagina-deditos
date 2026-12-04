-- ============================================================
-- DEDITOS CALI · Configuración de Supabase
-- ============================================================

-- 1. Tabla de pedidos
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_code text not null,
  created_at timestamptz not null default now(),
  status text not null default 'nuevo'
    check (status in ('nuevo', 'preparando', 'camino', 'entregado', 'cancelado')),
  customer_name text not null,
  customer_phone text not null,
  address text not null,
  barrio text,
  address_ref text,
  lat double precision,
  lng double precision,
  zone_name text,
  distance_km numeric(6,2),
  delivery_fee integer not null default 0,
  products_total integer not null,
  total integer not null,
  when_type text not null default 'asap',
  when_text text not null,
  payment_method text not null,
  notes text,
  items jsonb not null default '[]'::jsonb,
  inventory_deducted boolean not null default false
);

-- Añade la columna si orders ya existía sin ella
alter table public.orders
  add column if not exists inventory_deducted boolean not null default false;

create index if not exists orders_created_at_idx
  on public.orders (created_at desc);

create index if not exists orders_status_idx
  on public.orders (status);


-- 2. Tabla de inventario
create table if not exists public.inventory (
  id text primary key,
  size text not null check (size in ('tradicional', 'mini')),
  flavor_id text not null,
  flavor_name text not null,
  stock_units integer not null default 0,
  updated_at timestamptz not null default now()
);

insert into public.inventory (id, size, flavor_id, flavor_name, stock_units) values
  ('tradicional:queso',      'tradicional', 'queso',      'Queso',           0),
  ('tradicional:jamon',      'tradicional', 'jamon',      'Jamón y queso',   0),
  ('tradicional:hawaiano',   'tradicional', 'hawaiano',   'Hawaiano',        0),
  ('tradicional:bocadillo',  'tradicional', 'bocadillo',  'Queso bocadillo', 0),
  ('tradicional:tocineta',   'tradicional', 'tocineta',   'Queso tocineta',  0),
  ('tradicional:chocoqueso', 'tradicional', 'chocoqueso', 'Chocoqueso',      0),
  ('tradicional:chocolate',  'tradicional', 'chocolate',  'Chocolate',       0),
  ('mini:queso',             'mini',        'queso',      'Queso',           0),
  ('mini:jamon',             'mini',        'jamon',      'Jamón y queso',   0),
  ('mini:hawaiano',          'mini',        'hawaiano',   'Hawaiano',        0),
  ('mini:bocadillo',         'mini',        'bocadillo',  'Queso bocadillo', 0),
  ('mini:tocineta',          'mini',        'tocineta',   'Queso tocineta',  0)
on conflict (id) do nothing;


-- 3. Tabla keepalive
create table if not exists public.keepalive (
  id integer primary key,
  note text default 'ok'
);

insert into public.keepalive (id, note)
values (1, 'ok')
on conflict (id) do nothing;


-- 4. Suscripciones Web Push para notificaciones con la app Admin cerrada
create table if not exists public.push_subscriptions (
  endpoint text primary key,
  p256dh text not null,
  auth text not null,
  user_id uuid references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- 5. Row Level Security
alter table public.orders enable row level security;
alter table public.inventory enable row level security;
alter table public.keepalive enable row level security;
alter table public.push_subscriptions enable row level security;

-- Los clientes pueden crear pedidos
drop policy if exists "clientes_insertan_pedidos" on public.orders;

create policy "clientes_insertan_pedidos"
  on public.orders
  for insert
  to anon, authenticated
  with check (true);

-- Acceso de usuarios autenticados a pedidos
drop policy if exists "admin_lee_pedidos" on public.orders;

create policy "admin_lee_pedidos"
  on public.orders
  for select
  to authenticated
  using (true);

drop policy if exists "admin_actualiza_pedidos" on public.orders;

create policy "admin_actualiza_pedidos"
  on public.orders
  for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "admin_borra_pedidos" on public.orders;

create policy "admin_borra_pedidos"
  on public.orders
  for delete
  to authenticated
  using (true);

-- Todos pueden ver stock disponible; solo el Admin autenticado puede editar inventario
drop policy if exists "clientes_leen_inventario" on public.inventory;

create policy "clientes_leen_inventario"
  on public.inventory
  for select
  to anon, authenticated
  using (true);

drop policy if exists "admin_inventario" on public.inventory;

create policy "admin_inventario"
  on public.inventory
  for all
  to authenticated
  using (true)
  with check (true);

-- El workflow puede leer keepalive
drop policy if exists "keepalive_select" on public.keepalive;

create policy "keepalive_select"
  on public.keepalive
  for select
  to anon, authenticated
  using (true);

-- Solo el Admin autenticado gestiona sus suscripciones Push
drop policy if exists "admin_push_subs" on public.push_subscriptions;

create policy "admin_push_subs"
  on public.push_subscriptions
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);


-- 5. Realtime: agrega las tablas solo si aún no están publicadas
do $$
begin
  if not exists (
    select 1
    from pg_publication
    where pubname = 'supabase_realtime'
  ) then
    raise exception 'No existe la publicación supabase_realtime';
  end if;

  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'orders'
  ) then
    alter publication supabase_realtime add table public.orders;
  end if;

  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'inventory'
  ) then
    alter publication supabase_realtime add table public.inventory;
  end if;
end
$$;
