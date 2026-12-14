create type public.app_role as enum ('admin', 'customer');

create or replace function public.update_updated_at_column()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);
grant select, insert, update, delete on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users can view their own roles"
on public.user_roles for select to authenticated
using ((select auth.uid()) = user_id);

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = _user_id and role = _role
  )
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create policy "Admins can add roles"
on public.user_roles for insert to authenticated
with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can change roles"
on public.user_roles for update to authenticated
using ((select public.has_role((select auth.uid()), 'admin')))
with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can remove roles"
on public.user_roles for delete to authenticated
using ((select public.has_role((select auth.uid()), 'admin')));

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  image_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.categories to authenticated;
grant select on public.categories to anon;
grant all on public.categories to service_role;
alter table public.categories enable row level security;
create policy "Anyone can browse active categories"
on public.categories for select to anon
using (is_active);
create policy "Signed-in users can browse categories and admins can view all"
on public.categories for select to authenticated
using (is_active or (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can add categories"
on public.categories for insert to authenticated
with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can change categories"
on public.categories for update to authenticated
using ((select public.has_role((select auth.uid()), 'admin')))
with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can remove categories"
on public.categories for delete to authenticated
using ((select public.has_role((select auth.uid()), 'admin')));
create trigger update_categories_updated_at before update on public.categories
for each row execute function public.update_updated_at_column();

create table public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  sku text not null unique,
  category_id uuid not null references public.categories(id) on delete restrict,
  price numeric(12,2) not null check (price >= 0),
  currency text not null default 'CAD' check (currency in ('CAD', 'USD')),
  sale_price numeric(12,2) check (sale_price >= 0 and sale_price <= price),
  product_images text[] not null default '{}',
  material text,
  product_type text,
  weight_grams numeric(10,3) check (weight_grams >= 0),
  available_sizes text[] not null default '{}',
  available_colours text[] not null default '{}',
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  is_published boolean not null default false,
  is_featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.products to authenticated;
grant select on public.products to anon;
grant all on public.products to service_role;
alter table public.products enable row level security;
create policy "Anyone can browse published products"
on public.products for select to anon
using (is_published);
create policy "Signed-in users can browse products and admins can view all"
on public.products for select to authenticated
using (is_published or (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can add products"
on public.products for insert to authenticated
with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can change products"
on public.products for update to authenticated
using ((select public.has_role((select auth.uid()), 'admin')))
with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can remove products"
on public.products for delete to authenticated
using ((select public.has_role((select auth.uid()), 'admin')));
create trigger update_products_updated_at before update on public.products
for each row execute function public.update_updated_at_column();

create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  sku text not null unique,
  size text,
  colour text,
  price_adjustment numeric(12,2) not null default 0,
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, product_id),
  unique nulls not distinct (product_id, size, colour)
);
grant select, insert, update, delete on public.product_variants to authenticated;
grant select on public.product_variants to anon;
grant all on public.product_variants to service_role;
alter table public.product_variants enable row level security;
create policy "Anyone can browse variants of published products"
on public.product_variants for select to anon
using (exists (select 1 from public.products where products.id = product_id and products.is_published));
create policy "Signed-in users can browse variants and admins can view all"
on public.product_variants for select to authenticated
using (exists (select 1 from public.products where products.id = product_id and products.is_published) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can add product variants"
on public.product_variants for insert to authenticated
with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can change product variants"
on public.product_variants for update to authenticated
using ((select public.has_role((select auth.uid()), 'admin')))
with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can remove product variants"
on public.product_variants for delete to authenticated
using ((select public.has_role((select auth.uid()), 'admin')));
create trigger update_product_variants_updated_at before update on public.product_variants
for each row execute function public.update_updated_at_column();

create table public.inventory (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  variant_id uuid references public.product_variants(id) on delete cascade,
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  low_stock_threshold integer not null default 5 check (low_stock_threshold >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint inventory_variant_product_fk foreign key (variant_id, product_id)
    references public.product_variants(id, product_id) on delete cascade
);
grant select, insert, update, delete on public.inventory to authenticated;
grant all on public.inventory to service_role;
alter table public.inventory enable row level security;
create policy "Admins can view inventory"
on public.inventory for select to authenticated
using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can add inventory"
on public.inventory for insert to authenticated
with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can change inventory"
on public.inventory for update to authenticated
using ((select public.has_role((select auth.uid()), 'admin')))
with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can remove inventory"
on public.inventory for delete to authenticated
using ((select public.has_role((select auth.uid()), 'admin')));
create unique index inventory_product_unique_idx on public.inventory (product_id) where variant_id is null;
create unique index inventory_variant_unique_idx on public.inventory (variant_id) where variant_id is not null;
create trigger update_inventory_updated_at before update on public.inventory
for each row execute function public.update_updated_at_column();

create table public.inventory_adjustments (
  id uuid primary key default gen_random_uuid(),
  inventory_id uuid not null references public.inventory(id) on delete cascade,
  previous_quantity integer not null check (previous_quantity >= 0),
  new_quantity integer not null check (new_quantity >= 0),
  quantity_change integer generated always as (new_quantity - previous_quantity) stored,
  reason text not null,
  adjusted_by uuid,
  created_at timestamptz not null default now()
);
grant select on public.inventory_adjustments to authenticated;
grant all on public.inventory_adjustments to service_role;
alter table public.inventory_adjustments enable row level security;
create policy "Admins can view inventory adjustments"
on public.inventory_adjustments for select to authenticated
using ((select public.has_role((select auth.uid()), 'admin')));

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text,
  phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select on public.profiles to authenticated;
grant update (full_name, phone, updated_at) on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "Customers can view their own profile and admins can view all"
on public.profiles for select to authenticated
using ((select auth.uid()) = id or (select public.has_role((select auth.uid()), 'admin')));
create policy "Customers can update their own profile and admins can update all"
on public.profiles for update to authenticated
using ((select auth.uid()) = id or (select public.has_role((select auth.uid()), 'admin')))
with check ((select auth.uid()) = id or (select public.has_role((select auth.uid()), 'admin')));
create trigger update_profiles_updated_at before update on public.profiles
for each row execute function public.update_updated_at_column();

create table public.customer_addresses (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id) on delete cascade,
  address_line1 text not null,
  address_line2 text,
  city text not null,
  province_state text not null,
  postal_code text not null,
  country text not null check (country in ('Canada', 'USA')),
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.customer_addresses to authenticated;
grant all on public.customer_addresses to service_role;
alter table public.customer_addresses enable row level security;
create policy "Customers can view their own addresses and admins can view all"
on public.customer_addresses for select to authenticated
using ((select auth.uid()) = customer_id or (select public.has_role((select auth.uid()), 'admin')));
create policy "Customers can add their own addresses and admins can add all"
on public.customer_addresses for insert to authenticated
with check ((select auth.uid()) = customer_id or (select public.has_role((select auth.uid()), 'admin')));
create policy "Customers can change their own addresses and admins can change all"
on public.customer_addresses for update to authenticated
using ((select auth.uid()) = customer_id or (select public.has_role((select auth.uid()), 'admin')))
with check ((select auth.uid()) = customer_id or (select public.has_role((select auth.uid()), 'admin')));
create policy "Customers can remove their own addresses and admins can remove all"
on public.customer_addresses for delete to authenticated
using ((select auth.uid()) = customer_id or (select public.has_role((select auth.uid()), 'admin')));
create unique index customer_addresses_one_default_idx on public.customer_addresses (customer_id) where is_default;
create trigger update_customer_addresses_updated_at before update on public.customer_addresses
for each row execute function public.update_updated_at_column();

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid references public.profiles(id) on delete set null,
  order_number text not null unique default ('ALR-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10))),
  subtotal numeric(12,2) not null default 0 check (subtotal >= 0),
  discount numeric(12,2) not null default 0 check (discount >= 0 and discount <= subtotal),
  shipping_fee numeric(12,2) not null default 0 check (shipping_fee >= 0),
  tax_amount numeric(12,2) not null default 0 check (tax_amount >= 0),
  total_amount numeric(12,2) not null default 0 check (total_amount >= 0),
  currency text not null default 'CAD' check (currency in ('CAD', 'USD')),
  payment_status text not null default 'pending' check (payment_status in ('pending', 'paid', 'failed', 'partially_refunded', 'refunded')),
  status text not null default 'pending' check (status in ('pending', 'processing', 'shipped', 'delivered', 'cancelled')),
  shipping_address jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint orders_total_check check (total_amount = subtotal - discount + shipping_fee + tax_amount)
);
grant select, insert, update, delete on public.orders to authenticated;
grant all on public.orders to service_role;
alter table public.orders enable row level security;
create policy "Customers can view their own orders and admins can view all"
on public.orders for select to authenticated
using ((select auth.uid()) = customer_id or (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can add orders"
on public.orders for insert to authenticated
with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can change orders"
on public.orders for update to authenticated
using ((select public.has_role((select auth.uid()), 'admin')))
with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can remove orders"
on public.orders for delete to authenticated
using ((select public.has_role((select auth.uid()), 'admin')));
create trigger update_orders_updated_at before update on public.orders
for each row execute function public.update_updated_at_column();

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  variant_id uuid references public.product_variants(id) on delete set null,
  product_name text not null,
  sku text not null,
  size text,
  colour text,
  quantity integer not null check (quantity > 0),
  unit_price numeric(12,2) not null check (unit_price >= 0),
  total_price numeric(12,2) not null check (total_price >= 0),
  created_at timestamptz not null default now(),
  constraint order_items_total_check check (total_price = unit_price * quantity)
);
grant select, insert, update, delete on public.order_items to authenticated;
grant all on public.order_items to service_role;
alter table public.order_items enable row level security;
create policy "Customers can view their own order items and admins can view all"
on public.order_items for select to authenticated
using (exists (select 1 from public.orders where orders.id = order_id and orders.customer_id = (select auth.uid())) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can add order items"
on public.order_items for insert to authenticated
with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can change order items"
on public.order_items for update to authenticated
using ((select public.has_role((select auth.uid()), 'admin')))
with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can remove order items"
on public.order_items for delete to authenticated
using ((select public.has_role((select auth.uid()), 'admin')));

create index products_category_id_idx on public.products (category_id);
create index products_published_idx on public.products (is_published);
create index product_variants_product_id_idx on public.product_variants (product_id);
create index inventory_product_id_idx on public.inventory (product_id);
create index inventory_variant_id_idx on public.inventory (variant_id);
create index inventory_adjustments_inventory_id_idx on public.inventory_adjustments (inventory_id);
create index customer_addresses_customer_id_idx on public.customer_addresses (customer_id);
create index orders_customer_id_idx on public.orders (customer_id);
create index order_items_order_id_idx on public.order_items (order_id);
create index order_items_product_id_idx on public.order_items (product_id);
create index order_items_variant_id_idx on public.order_items (variant_id);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''), new.email)
  on conflict (id) do nothing;
  insert into public.user_roles (user_id, role)
  values (new.id, 'customer')
  on conflict (user_id, role) do nothing;
  return new;
end;
$$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

insert into public.profiles (id, full_name, email)
select id, coalesce(raw_user_meta_data ->> 'full_name', ''), email from auth.users
on conflict (id) do nothing;
insert into public.user_roles (user_id, role)
select id, 'customer' from auth.users
on conflict (user_id, role) do nothing;

create or replace function public.record_inventory_adjustment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' or new.stock_quantity is distinct from old.stock_quantity then
    insert into public.inventory_adjustments (inventory_id, previous_quantity, new_quantity, reason, adjusted_by)
    values (new.id, case when tg_op = 'INSERT' then 0 else old.stock_quantity end, new.stock_quantity, case when tg_op = 'INSERT' then 'Initial stock' else 'Stock quantity updated' end, auth.uid());
  end if;
  return new;
end;
$$;
revoke execute on function public.record_inventory_adjustment() from public, anon, authenticated;

create trigger record_inventory_adjustment
after insert or update of stock_quantity on public.inventory
for each row execute function public.record_inventory_adjustment();

create or replace function public.sync_inventory_from_product()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if pg_trigger_depth() > 1 then return new; end if;
  insert into public.inventory (product_id, stock_quantity)
  values (new.id, new.stock_quantity)
  on conflict (product_id) where variant_id is null
  do update set stock_quantity = excluded.stock_quantity;
  return new;
end;
$$;
revoke execute on function public.sync_inventory_from_product() from public, anon, authenticated;

create trigger sync_inventory_from_product
after insert or update of stock_quantity on public.products
for each row execute function public.sync_inventory_from_product();

create or replace function public.sync_inventory_from_variant()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if pg_trigger_depth() > 1 then return new; end if;
  insert into public.inventory (product_id, variant_id, stock_quantity)
  values (new.product_id, new.id, new.stock_quantity)
  on conflict (variant_id) where variant_id is not null
  do update set stock_quantity = excluded.stock_quantity;
  return new;
end;
$$;
revoke execute on function public.sync_inventory_from_variant() from public, anon, authenticated;

create trigger sync_inventory_from_variant
after insert or update of stock_quantity on public.product_variants
for each row execute function public.sync_inventory_from_variant();

create or replace function public.sync_source_from_inventory()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if pg_trigger_depth() > 1 then return new; end if;
  if new.variant_id is null then
    update public.products set stock_quantity = new.stock_quantity
    where id = new.product_id and stock_quantity is distinct from new.stock_quantity;
  else
    update public.product_variants set stock_quantity = new.stock_quantity
    where id = new.variant_id and stock_quantity is distinct from new.stock_quantity;
  end if;
  return new;
end;
$$;
revoke execute on function public.sync_source_from_inventory() from public, anon, authenticated;

create trigger sync_source_from_inventory
after insert or update of stock_quantity on public.inventory
for each row execute function public.sync_source_from_inventory();