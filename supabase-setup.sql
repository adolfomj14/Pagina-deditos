-- ============================================================
-- DEDITOS CALI · Configuración de Supabase
-- ============================================================

-- 1. Tabla de pedidos
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_code text not null,
  created_at timestamptz not null default now(),
  status text not null default 'nuevo'
    check (status in ('nuevo', 'aceptado', 'preparando', 'por_despachar', 'camino', 'entregado', 'cancelado')),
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
  duplicate_reviewed boolean not null default false,
  paid boolean not null default false
);

-- Añade las columnas si orders ya existía sin ellas
alter table public.orders
  add column if not exists inventory_deducted boolean not null default false;
alter table public.orders
  add column if not exists duplicate_reviewed boolean not null default false;
alter table public.orders
  add column if not exists scheduled_date date;
alter table public.orders
  add column if not exists paid boolean not null default false;

alter table public.orders drop constraint if exists orders_status_check;
alter table public.orders add constraint orders_status_check
  check (status in ('nuevo', 'aceptado', 'preparando', 'por_despachar', 'camino', 'entregado', 'cancelado'));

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

-- 4b. Configuración dinámica del menú (sabores, precios, pagos, domicilios y bloqueos de agenda)
create table if not exists public.menu_overrides (
  id text primary key default 'default',
  disabled_flavors jsonb not null default '[]'::jsonb,
  price_overrides jsonb not null default '{}'::jsonb,
  payment_overrides jsonb not null default '{}'::jsonb,
  delivery_overrides jsonb not null default '{}'::jsonb,
  blocked_slots jsonb not null default '{"dates":[],"slots":[]}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.menu_overrides
  add column if not exists payment_overrides jsonb not null default '{}'::jsonb;
alter table public.menu_overrides
  add column if not exists delivery_overrides jsonb not null default '{}'::jsonb;
alter table public.menu_overrides
  add column if not exists blocked_slots jsonb not null default '{"dates":[],"slots":[]}'::jsonb;
insert into public.menu_overrides (id) values ('default') on conflict (id) do nothing;
alter table public.menu_overrides enable row level security;

-- 4c. Gastos y compras del negocio (contabilidad en Admin)
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  expense_date date not null default ((now() at time zone 'America/Bogota')::date),
  category text not null check (category in ('Insumos', 'Domicilios', 'Empaques', 'Servicios', 'Publicidad', 'Otros')),
  description text not null,
  amount integer not null check (amount > 0),
  payment_method text not null default 'Nequi'
);
create index if not exists expenses_date_idx on public.expenses (expense_date desc);
alter table public.expenses enable row level security;

-- 4d. Rastreo en tiempo real de entregas (domiciliario -> admin -> cliente)
create table if not exists public.order_tracking (
  order_id uuid primary key references public.orders(id) on delete cascade,
  order_code text not null,
  driver_token text not null unique,
  track_token text not null unique,
  active boolean not null default false,
  started_at timestamptz,
  ended_at timestamptz,
  driver_lat double precision,
  driver_lng double precision,
  driver_accuracy numeric(7,1),
  dest_lat double precision,
  dest_lng double precision,
  updated_at timestamptz not null default now()
);
create index if not exists order_tracking_active_idx on public.order_tracking (active) where active = true;
alter table public.order_tracking enable row level security;

-- Cierra automáticamente el rastreo si Admin marca el pedido como entregado o cancelado
create or replace function public.stop_tracking_on_order_end()
returns trigger
language plpgsql
security definer
as $$
begin
  if new.status in ('entregado', 'cancelado') and old.status is distinct from new.status then
    update public.order_tracking
    set active = false,
        ended_at = coalesce(ended_at, now()),
        updated_at = now()
    where order_id = new.id
      and active = true;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_stop_tracking_on_order_end on public.orders;
create trigger trg_stop_tracking_on_order_end
  after update of status on public.orders
  for each row
  execute function public.stop_tracking_on_order_end();

-- Solo Admin autenticado genera/obtiene los tokens de rastreo de un pedido
create or replace function public.ensure_order_tracking(p_order_id uuid)
returns public.order_tracking
language plpgsql
security definer
as $$
declare
  v_ord public.orders;
  v_row public.order_tracking;
begin
  if auth.uid() is null then
    raise exception 'No autorizado';
  end if;

  select * into v_ord from public.orders where id = p_order_id;
  if not found then
    raise exception 'Pedido no encontrado';
  end if;

  insert into public.order_tracking (
    order_id, order_code, driver_token, track_token, dest_lat, dest_lng
  ) values (
    v_ord.id,
    v_ord.order_code,
    replace(gen_random_uuid()::text, '-', ''),
    replace(gen_random_uuid()::text, '-', ''),
    v_ord.lat,
    v_ord.lng
  )
  on conflict (order_id) do update
    set dest_lat = coalesce(public.order_tracking.dest_lat, excluded.dest_lat),
        dest_lng = coalesce(public.order_tracking.dest_lng, excluded.dest_lng)
  returning * into v_row;

  return v_row;
end;
$$;

revoke all on function public.ensure_order_tracking(uuid) from public;
grant execute on function public.ensure_order_tracking(uuid) to authenticated;

-- El domiciliario consulta los datos de entrega de su enlace único
create or replace function public.get_driver_order(p_driver_token text)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_tr public.order_tracking;
  v_ord public.orders;
begin
  select * into v_tr from public.order_tracking where driver_token = trim(coalesce(p_driver_token, ''));
  if not found then
    return jsonb_build_object('ok', false, 'error', 'Enlace inválido o expirado');
  end if;
  select * into v_ord from public.orders where id = v_tr.order_id;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'Pedido no encontrado');
  end if;

  return jsonb_build_object(
    'ok', true,
    'order_id', v_ord.id,
    'order_code', v_ord.order_code,
    'status', v_ord.status,
    'customer_name', v_ord.customer_name,
    'customer_phone', v_ord.customer_phone,
    'address', v_ord.address,
    'barrio', v_ord.barrio,
    'address_ref', v_ord.address_ref,
    'dest_lat', coalesce(v_tr.dest_lat, v_ord.lat),
    'dest_lng', coalesce(v_tr.dest_lng, v_ord.lng),
    'zone_name', v_ord.zone_name,
    'payment_method', v_ord.payment_method,
    'total', v_ord.total,
    'when_text', v_ord.when_text,
    'notes', v_ord.notes,
    'items', v_ord.items,
    'active', v_tr.active,
    'started_at', v_tr.started_at,
    'ended_at', v_tr.ended_at,
    'driver_lat', v_tr.driver_lat,
    'driver_lng', v_tr.driver_lng,
    'updated_at', v_tr.updated_at
  );
end;
$$;

grant execute on function public.get_driver_order(text) to anon, authenticated;

-- El domiciliario inicia el envío y pasa el pedido a estado "camino"
create or replace function public.driver_start_tracking(
  p_driver_token text,
  p_lat double precision default null,
  p_lng double precision default null,
  p_acc numeric default null
)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_tr public.order_tracking;
  v_status text;
begin
  select * into v_tr from public.order_tracking where driver_token = trim(coalesce(p_driver_token, ''));
  if not found then
    return jsonb_build_object('ok', false, 'error', 'Enlace inválido');
  end if;

  select status into v_status from public.orders where id = v_tr.order_id;
  if v_status in ('entregado', 'cancelado') then
    return jsonb_build_object('ok', false, 'active', false, 'status', v_status, 'error', 'Este pedido ya fue finalizado');
  end if;

  update public.order_tracking
  set active = true,
      started_at = coalesce(started_at, now()),
      ended_at = null,
      driver_lat = coalesce(p_lat, driver_lat),
      driver_lng = coalesce(p_lng, driver_lng),
      driver_accuracy = coalesce(p_acc, driver_accuracy),
      updated_at = now()
  where order_id = v_tr.order_id;

  update public.orders
  set status = 'camino'
  where id = v_tr.order_id
    and status not in ('entregado', 'cancelado');

  return jsonb_build_object('ok', true, 'active', true, 'status', 'camino');
end;
$$;

grant execute on function public.driver_start_tracking(text, double precision, double precision, numeric) to anon, authenticated;

-- El domiciliario actualiza su coordenada GPS mientras esté activo
create or replace function public.driver_update_location(
  p_driver_token text,
  p_lat double precision,
  p_lng double precision,
  p_acc numeric default null
)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_tr public.order_tracking;
  v_status text;
begin
  select * into v_tr from public.order_tracking where driver_token = trim(coalesce(p_driver_token, ''));
  if not found then
    return jsonb_build_object('ok', false, 'active', false, 'error', 'Enlace inválido');
  end if;

  select status into v_status from public.orders where id = v_tr.order_id;
  if not v_tr.active or v_status in ('entregado', 'cancelado') then
    if v_tr.active then
      update public.order_tracking
      set active = false, ended_at = coalesce(ended_at, now()), updated_at = now()
      where order_id = v_tr.order_id;
    end if;
    return jsonb_build_object('ok', false, 'active', false, 'status', v_status);
  end if;

  update public.order_tracking
  set driver_lat = p_lat,
      driver_lng = p_lng,
      driver_accuracy = p_acc,
      updated_at = now()
  where order_id = v_tr.order_id;

  return jsonb_build_object('ok', true, 'active', true, 'status', v_status);
end;
$$;

grant execute on function public.driver_update_location(text, double precision, double precision, numeric) to anon, authenticated;

-- El domiciliario marca la entrega como completada y detiene el rastreo
create or replace function public.driver_finish_tracking(p_driver_token text)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_tr public.order_tracking;
  v_status text;
begin
  select * into v_tr from public.order_tracking where driver_token = trim(coalesce(p_driver_token, ''));
  if not found then
    return jsonb_build_object('ok', false, 'error', 'Enlace inválido');
  end if;

  select status into v_status from public.orders where id = v_tr.order_id;
  if v_status = 'cancelado' then
    update public.order_tracking
    set active = false, ended_at = coalesce(ended_at, now()), updated_at = now()
    where order_id = v_tr.order_id;
    return jsonb_build_object('ok', false, 'active', false, 'status', 'cancelado');
  end if;

  update public.order_tracking
  set active = false,
      ended_at = coalesce(ended_at, now()),
      updated_at = now()
  where order_id = v_tr.order_id;

  update public.orders
  set status = 'entregado'
  where id = v_tr.order_id
    and status <> 'cancelado';

  return jsonb_build_object('ok', true, 'active', false, 'status', 'entregado');
end;
$$;

grant execute on function public.driver_finish_tracking(text) to anon, authenticated;

-- Consulta pública para el cliente (solo coordenadas del domicilio si el rastreo está activo, sin PII)
create or replace function public.get_public_tracking(p_track_token text)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_tr public.order_tracking;
  v_ord record;
  v_is_live boolean;
begin
  select * into v_tr from public.order_tracking where track_token = trim(coalesce(p_track_token, ''));
  if not found then
    return jsonb_build_object('ok', false, 'error', 'Enlace de rastreo no válido');
  end if;

  select status, when_type, when_text, scheduled_date, zone_name
  into v_ord
  from public.orders
  where id = v_tr.order_id;

  v_is_live := v_tr.active and v_ord.status not in ('entregado', 'cancelado');

  return jsonb_build_object(
    'ok', true,
    'order_code', v_tr.order_code,
    'status', v_ord.status,
    'when_type', v_ord.when_type,
    'when_text', v_ord.when_text,
    'scheduled_date', v_ord.scheduled_date,
    'zone_name', v_ord.zone_name,
    'active', v_is_live,
    'started_at', v_tr.started_at,
    'ended_at', v_tr.ended_at,
    'updated_at', v_tr.updated_at,
    'dest_lat', v_tr.dest_lat,
    'dest_lng', v_tr.dest_lng,
    'driver_lat', case when v_is_live then v_tr.driver_lat else null end,
    'driver_lng', case when v_is_live then v_tr.driver_lng else null end,
    'driver_accuracy', case when v_is_live then v_tr.driver_accuracy else null end
  );
end;
$$;

grant execute on function public.get_public_tracking(text) to anon, authenticated;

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

-- Suma horas hábiles de anticipación (7 AM - 5 PM hora Colombia, saltando 12 PM - 1 PM)
create or replace function public.working_prep_end(p_from timestamptz, p_lead_hours integer)
returns timestamp
language plpgsql
immutable
as $$
declare
  v_cur timestamp := p_from at time zone 'America/Bogota';
  v_rem integer := p_lead_hours * 60;
  v_day date;
  v_cur_min integer;
  v_iv integer[][];
  v_a integer;
  v_b integer;
  v_eff integer;
  v_avail integer;
begin
  v_iv := array[[420, 720], [780, 1020]]; -- 07:00-12:00 y 13:00-17:00
  for i in 0..30 loop
    v_day := v_cur::date + i;
    v_cur_min := case when i = 0 then (extract(hour from v_cur)::integer * 60 + extract(minute from v_cur)::integer) else 0 end;
    for j in 1..2 loop
      v_a := v_iv[j][1];
      v_b := v_iv[j][2];
      v_eff := greatest(v_a, v_cur_min);
      if v_b > v_eff then
        v_avail := v_b - v_eff;
        if v_rem <= v_avail then
          return v_day::timestamp + make_interval(mins => v_eff + v_rem);
        end if;
        v_rem := v_rem - v_avail;
      end if;
    end loop;
  end loop;
  return v_cur + make_interval(hours => p_lead_hours);
end;
$$;

-- RPC segura para que el cliente cree el pedido y reciba su número mensual (#001, #002...)
-- Incluye validaciones y límite anti-spam por número de celular
create or replace function public.place_order(p jsonb)
returns text
language plpgsql
security definer
as $$
declare
  v_order_id uuid;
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

  -- Capacidad y anticipación hábil por bloque horario
  if coalesce(p->>'when_type', 'asap') = 'programado' then
    declare
      v_date date := nullif(trim(coalesce(p->>'scheduled_date', '')), '')::date;
      v_when text := left(trim(coalesce(p->>'when_text', '')), 120);
      v_my_deditos integer := 0;
      v_slot_count integer := 0;
      v_slot_max integer := 0;
      v_lead_h integer := 2;
      v_m text[];
      v_slot_h integer;
      v_slot_ts timestamp;
      v_min_ts timestamp;
      v_blocked jsonb;
      v_slot_part text;
    begin
      select coalesce(sum(coalesce((it->>'boxQty')::integer, 0) * coalesce((it->>'count')::integer, 1)), 0)
      into v_my_deditos
      from jsonb_array_elements(coalesce(p->'items', '[]'::jsonb)) it
      where coalesce(it->>'type', 'box') = 'box';

      v_lead_h := case when v_my_deditos <= 40 then 2 when v_my_deditos <= 100 then 4 else 6 end;

      -- Valida que el bloque respete el horario (6 AM - 7 PM sin 12-1 PM) y la anticipación hábil
      v_m := regexp_match(v_when, '(\d{1,2}):(\d{2})\s*(AM|PM)');
      if v_date is null or v_m is null then
        raise exception 'Fecha o bloque horario inválido.';
      end if;

      -- Valida cierres de fecha o franja configurados desde Admin
      select blocked_slots into v_blocked from public.menu_overrides where id = 'default';
      v_slot_part := coalesce(split_part(v_when, ' · ', 2), v_when);
      if v_blocked is not null then
        if exists (select 1 from jsonb_array_elements_text(coalesce(v_blocked->'dates', '[]'::jsonb)) d where d = v_date::text)
           or exists (select 1 from jsonb_array_elements_text(coalesce(v_blocked->'slots', '[]'::jsonb)) s where s = (v_date::text || '|' || v_slot_part)) then
          raise exception 'Esa fecha o bloque horario fue cerrado por el negocio. Escoge otro.';
        end if;
      end if;
      v_slot_h := v_m[1]::integer;
      if upper(v_m[3]) = 'PM' and v_slot_h < 12 then v_slot_h := v_slot_h + 12; end if;
      if upper(v_m[3]) = 'AM' and v_slot_h = 12 then v_slot_h := 0; end if;
      if v_slot_h < 6 or v_slot_h >= 19 or v_slot_h = 12 then
        raise exception 'Ese bloque horario no está disponible.';
      end if;
      v_slot_ts := v_date::timestamp + make_interval(hours => v_slot_h, mins => v_m[2]::integer);
      v_min_ts := public.working_prep_end(now(), v_lead_h);
      if v_slot_ts < v_min_ts then
        raise exception 'Tu pedido (% dedos) requiere % horas hábiles de anticipación. Escoge un bloque posterior.', v_my_deditos, v_lead_h;
      end if;

      select count(*), coalesce(max((
        select coalesce(sum(coalesce((it->>'boxQty')::integer, 0) * coalesce((it->>'count')::integer, 1)), 0)
        from jsonb_array_elements(o.items) it
        where coalesce(it->>'type', 'box') = 'box'
      )), 0)
      into v_slot_count, v_slot_max
      from public.orders o
      where o.when_type = 'programado'
        and o.status <> 'cancelado'
        and o.scheduled_date = v_date
        and o.when_text = v_when;

      if v_slot_count >= 2 then
        raise exception 'Ese bloque horario ya está lleno (2 pedidos). Escoge otro bloque.';
      end if;
      if v_slot_max > 100 then
        raise exception 'Ese bloque horario ya está reservado por un pedido de más de 100 deditos. Escoge otro bloque.';
      end if;
      if v_slot_count >= 1 and v_my_deditos > 100 then
        raise exception 'Tu pedido supera los 100 deditos y ese bloque ya tiene otro pedido. Escoge un bloque libre.';
      end if;
    end;
  end if;

  insert into public.orders (
    order_code, status, customer_name, customer_phone,
    address, barrio, address_ref, lat, lng, zone_name,
    distance_km, delivery_fee, products_total, total,
    when_type, when_text, scheduled_date, payment_method, notes, items, inventory_deducted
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
    coalesce(p->'items', '[]'::jsonb),
    true
  )
  returning id, order_code into v_order_id, v_code;

  insert into public.order_tracking (
    order_id, order_code, driver_token, track_token, dest_lat, dest_lng
  ) values (
    v_order_id,
    v_code,
    replace(gen_random_uuid()::text, '-', ''),
    replace(gen_random_uuid()::text, '-', ''),
    (p->>'lat')::double precision,
    (p->>'lng')::double precision
  )
  on conflict (order_id) do nothing;

  -- Descuenta de una vez del inventario al entrar el pedido
  declare
    it jsonb;
    v_sz text;
    v_units integer;
    v_flen integer;
    v_base integer;
    v_rem integer;
    v_idx integer;
    v_fid text;
    v_add integer;
  begin
    for it in select * from jsonb_array_elements(coalesce(p->'items', '[]'::jsonb)) loop
      if coalesce(it->>'type', 'box') = 'box' and coalesce((it->>'boxQty')::integer, 0) > 0 then
        v_sz := coalesce(it->>'size', 'tradicional');
        v_units := (it->>'boxQty')::integer * coalesce((it->>'count')::integer, 1);
        v_flen := jsonb_array_length(coalesce(it->'flavors', '[]'::jsonb));
        if v_flen > 0 then
          v_base := v_units / v_flen;
          v_rem := v_units % v_flen;
          v_idx := 0;
          for v_fid in select jsonb_array_elements_text(it->'flavors') loop
            v_add := v_base + (case when v_idx < v_rem then 1 else 0 end);
            v_idx := v_idx + 1;
            update public.inventory
            set stock_units = stock_units - v_add, updated_at = now()
            where id = v_sz || ':' || v_fid;
          end loop;
        end if;
      end if;
    end loop;
  end;

  return v_code;
end;
$$;

grant execute on function public.place_order(jsonb) to anon, authenticated;

-- Devuelve order_code + track_token para que la tienda/bot entregue enlace de agenda y rastreo al instante
create or replace function public.place_order_full(p jsonb)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_code text;
  v_track_token text;
begin
  v_code := public.place_order(p);
  select t.track_token into v_track_token
  from public.orders o
  join public.order_tracking t on t.order_id = o.id
  where o.order_code = v_code
  order by o.created_at desc
  limit 1;
  return jsonb_build_object('order_code', v_code, 'track_token', v_track_token);
end;
$$;

grant execute on function public.place_order_full(jsonb) to anon, authenticated;

-- Pedido manual creado por Admin autenticado (WhatsApp/Instagram): descuenta inventario y genera rastreo sin límite anti-spam
create or replace function public.create_admin_order(p jsonb)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_order_id uuid;
  v_code text;
  v_track_token text := replace(gen_random_uuid()::text, '-', '');
  v_driver_token text := replace(gen_random_uuid()::text, '-', '');
  it jsonb;
  v_sz text;
  v_units integer;
  v_flen integer;
  v_base integer;
  v_rem integer;
  v_idx integer;
  v_fid text;
  v_add integer;
begin
  if auth.uid() is null then
    raise exception 'No autorizado';
  end if;
  if coalesce((p->>'total')::integer, 0) <= 0 or jsonb_array_length(coalesce(p->'items', '[]'::jsonb)) = 0 then
    raise exception 'El pedido debe tener al menos un producto';
  end if;

  insert into public.orders (
    order_code, status, customer_name, customer_phone,
    address, barrio, address_ref, lat, lng, zone_name,
    distance_km, delivery_fee, products_total, total,
    when_type, when_text, scheduled_date, payment_method, notes, items,
    inventory_deducted, paid
  ) values (
    '000',
    coalesce(nullif(trim(p->>'status'), ''), 'aceptado'),
    left(trim(coalesce(p->>'customer_name', 'Cliente')), 120),
    left(trim(coalesce(p->>'customer_phone', '')), 30),
    left(trim(coalesce(p->>'address', 'Sin dirección')), 200),
    nullif(left(trim(coalesce(p->>'barrio', '')), 100), ''),
    nullif(left(trim(coalesce(p->>'address_ref', '')), 200), ''),
    (p->>'lat')::double precision,
    (p->>'lng')::double precision,
    nullif(left(trim(coalesce(p->>'zone_name', '')), 80), ''),
    (p->>'distance_km')::numeric,
    coalesce((p->>'delivery_fee')::integer, 0),
    coalesce((p->>'products_total')::integer, (p->>'total')::integer),
    (p->>'total')::integer,
    coalesce(nullif(p->>'when_type', ''), 'asap'),
    left(trim(coalesce(p->>'when_text', 'Entrega inmediata')), 120),
    coalesce(nullif(trim(coalesce(p->>'scheduled_date', '')), '')::date, (now() at time zone 'America/Bogota')::date),
    left(trim(coalesce(p->>'payment_method', 'Nequi')), 60),
    nullif(left(trim(coalesce(p->>'notes', '')), 250), ''),
    coalesce(p->'items', '[]'::jsonb),
    true,
    coalesce((p->>'paid')::boolean, false)
  )
  returning id, order_code into v_order_id, v_code;

  insert into public.order_tracking (
    order_id, order_code, driver_token, track_token, dest_lat, dest_lng
  ) values (
    v_order_id, v_code, v_driver_token, v_track_token,
    (p->>'lat')::double precision, (p->>'lng')::double precision
  ) on conflict (order_id) do nothing;

  for it in select * from jsonb_array_elements(coalesce(p->'items', '[]'::jsonb)) loop
    if coalesce(it->>'type', 'box') = 'box' and coalesce((it->>'boxQty')::integer, 0) > 0 then
      v_sz := coalesce(it->>'size', 'tradicional');
      v_units := (it->>'boxQty')::integer * coalesce((it->>'count')::integer, 1);
      v_flen := jsonb_array_length(coalesce(it->'flavors', '[]'::jsonb));
      if v_flen > 0 then
        v_base := v_units / v_flen;
        v_rem := v_units % v_flen;
        v_idx := 0;
        for v_fid in select jsonb_array_elements_text(it->'flavors') loop
          v_add := v_base + (case when v_idx < v_rem then 1 else 0 end);
          v_idx := v_idx + 1;
          update public.inventory
          set stock_units = stock_units - v_add, updated_at = now()
          where id = v_sz || ':' || v_fid;
        end loop;
      end if;
    end if;
  end loop;

  return jsonb_build_object('order_id', v_order_id, 'order_code', v_code, 'track_token', v_track_token);
end;
$$;

revoke all on function public.create_admin_order(jsonb) from public;
grant execute on function public.create_admin_order(jsonb) to authenticated;

-- Consulta segura de ocupación de bloques horarios (sin exponer datos de clientes)
create or replace function public.get_slot_usage(p_from date, p_to date)
returns table(scheduled_date date, when_text text, order_count integer, max_deditos integer)
language sql
security definer
as $$
  select
    o.scheduled_date,
    o.when_text,
    count(*)::integer as order_count,
    coalesce(max((
      select coalesce(sum(coalesce((it->>'boxQty')::integer, 0) * coalesce((it->>'count')::integer, 1)), 0)
      from jsonb_array_elements(o.items) it
      where coalesce(it->>'type', 'box') = 'box'
    )), 0)::integer as max_deditos
  from public.orders o
  where o.when_type = 'programado'
    and o.status <> 'cancelado'
    and o.scheduled_date between p_from and p_to
  group by o.scheduled_date, o.when_text;
$$;

grant execute on function public.get_slot_usage(date, date) to anon, authenticated;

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

-- Solo el Admin autenticado gestiona rastreos directamente
drop policy if exists "admin_rastreo" on public.order_tracking;
create policy "admin_rastreo"
  on public.order_tracking for all
  to authenticated
  using (true)
  with check (true);

-- Solo el Admin autenticado gestiona gastos
drop policy if exists "admin_gastos" on public.expenses;
create policy "admin_gastos"
  on public.expenses for all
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

  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'order_tracking'
  ) then
    alter publication supabase_realtime add table public.order_tracking;
  end if;
end
$$;
