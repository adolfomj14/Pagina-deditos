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
  scheduled_date date,
  payment_method text not null,
  notes text,
  items jsonb not null default '[]'::jsonb,
  inventory_deducted boolean not null default false,
  duplicate_reviewed boolean not null default false
);

-- Añade las columnas si orders ya existía sin ellas
alter table public.orders
  add column if not exists inventory_deducted boolean not null default false;
alter table public.orders
  add column if not exists duplicate_reviewed boolean not null default false;
alter table public.orders
  add column if not exists scheduled_date date;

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

-- 4b. Configuración dinámica del menú (pausar sabores, ajustar precios y métodos de pago desde Admin)
create table if not exists public.menu_overrides (
  id text primary key default 'default',
  disabled_flavors jsonb not null default '[]'::jsonb,
  price_overrides jsonb not null default '{}'::jsonb,
  payment_overrides jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.menu_overrides
  add column if not exists payment_overrides jsonb not null default '{}'::jsonb;
insert into public.menu_overrides (id) values ('default') on conflict (id) do nothing;
alter table public.menu_overrides enable row level security;

-- 5. Numeración mensual secuencial (001, 002, ... reinicia cada mes)
create table if not exists public.monthly_counters (
  month_key text primary key,
  last_num integer not null default 0
);

create or replace function public.assign_monthly_order_code()
returns trigger
language plpgsql
security definer
as $$
declare
  mk text := to_char(now() at time zone 'America/Bogota', 'YYYY-MM');
  next_n integer;
begin
  insert into public.monthly_counters (month_key, last_num)
  values (mk, 1)
  on conflict (month_key)
  do update set last_num = public.monthly_counters.last_num + 1
  returning last_num into next_n;

  new.order_code := lpad(next_n::text, 3, '0');
  return new;
end;
$$;

drop trigger if exists trg_assign_monthly_order_code on public.orders;
create trigger trg_assign_monthly_order_code
  before insert on public.orders
  for each row
  execute function public.assign_monthly_order_code();

-- RPC segura para que el cliente cree el pedido y reciba su número mensual (#001, #002...)
-- Incluye validaciones y límite anti-spam por número de celular
create or replace function public.place_order(p jsonb)
returns text
language plpgsql
security definer
as $$
declare
  v_code text;
  v_phone text := regexp_replace(coalesce(p->>'customer_phone', ''), '\D', '', 'g');
  v_recent_count integer;
  v_dup_recent boolean;
begin
  v_phone := regexp_replace(v_phone, '^57', '');

  if length(trim(coalesce(p->>'customer_name', ''))) < 2 or length(trim(coalesce(p->>'customer_name', ''))) > 60 then
    raise exception 'Nombre inválido';
  end if;
  if v_phone !~ '^3[0-9]{9}$' then
    raise exception 'Celular inválido (debe tener 10 dígitos)';
  end if;
  if length(trim(coalesce(p->>'address', ''))) < 3 then
    raise exception 'Dirección inválida';
  end if;
  if coalesce((p->>'total')::integer, 0) <= 0 or jsonb_array_length(coalesce(p->'items', '[]'::jsonb)) = 0 then
    raise exception 'El pedido debe tener al menos un producto';
  end if;

  -- Evita doble clic / bot: mismo celular + mismo total en los últimos 60 segundos
  select exists (
    select 1 from public.orders
    where regexp_replace(regexp_replace(customer_phone, '\D', '', 'g'), '^57', '') = v_phone
      and total = (p->>'total')::integer
      and status <> 'cancelado'
      and created_at > now() - interval '60 seconds'
  ) into v_dup_recent;

  if v_dup_recent then
    raise exception 'Ya enviaste este pedido hace unos segundos. Espera un momento.';
  end if;

  -- Límite anti-spam: máximo 3 pedidos por celular cada 15 minutos
  select count(*) into v_recent_count
  from public.orders
  where regexp_replace(regexp_replace(customer_phone, '\D', '', 'g'), '^57', '') = v_phone
    and created_at > now() - interval '15 minutes';

  if v_recent_count >= 3 then
    raise exception 'Has enviado varios pedidos seguidos. Espera unos minutos antes de enviar otro.';
  end if;

  insert into public.orders (
    order_code, status, customer_name, customer_phone,
    address, barrio, address_ref, lat, lng, zone_name,
    distance_km, delivery_fee, products_total, total,
    when_type, when_text, scheduled_date, payment_method, notes, items
  ) values (
    '000',
    'nuevo',
    left(trim(p->>'customer_name'), 120),
    left(trim(p->>'customer_phone'), 30),
    left(trim(p->>'address'), 200),
    nullif(left(trim(coalesce(p->>'barrio', '')), 100), ''),
    nullif(left(trim(coalesce(p->>'address_ref', '')), 200), ''),
    (p->>'lat')::double precision,
    (p->>'lng')::double precision,
    nullif(left(trim(coalesce(p->>'zone_name', '')), 80), ''),
    (p->>'distance_km')::numeric,
    coalesce((p->>'delivery_fee')::integer, 0),
    (p->>'products_total')::integer,
    (p->>'total')::integer,
    coalesce(p->>'when_type', 'asap'),
    left(trim(coalesce(p->>'when_text', '')), 120),
    nullif(trim(coalesce(p->>'scheduled_date', '')), '')::date,
    left(trim(coalesce(p->>'payment_method', '')), 60),
    nullif(left(trim(coalesce(p->>'notes', '')), 250), ''),
    coalesce(p->'items', '[]'::jsonb)
  )
  returning order_code into v_code;

  return v_code;
end;
$$;

grant execute on function public.place_order(jsonb) to anon, authenticated;

-- 6. Row Level Security
alter table public.orders enable row level security;
alter table public.inventory enable row level security;
alter table public.keepalive enable row level security;
alter table public.push_subscriptions enable row level security;

-- Todo pedido público pasa por place_order (con límite anti-spam); solo authenticated inserta directo
drop policy if exists "clientes_insertan_pedidos" on public.orders;

create policy "clientes_insertan_pedidos"
  on public.orders
  for insert
  to authenticated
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

-- Todos leen menu_overrides; solo Admin autenticado edita
drop policy if exists "clientes_leen_menu" on public.menu_overrides;
create policy "clientes_leen_menu"
  on public.menu_overrides for select
  to anon, authenticated
  using (true);

drop policy if exists "admin_edita_menu" on public.menu_overrides;
create policy "admin_edita_menu"
  on public.menu_overrides for all
  to authenticated
  using (true)
  with check (true);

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
