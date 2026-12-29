create schema if not exists private;

create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 120),
  town text not null check (char_length(town) between 2 and 80),
  province text not null check (char_length(province) between 2 and 80),
  country text not null default 'ZA',
  roles text[] not null check (cardinality(roles) > 0 and roles <@ array['seller','buyer','supplier','customer']),
  min_litres numeric(10,2) not null default 0 check (min_litres >= 0),
  status text not null default 'pending' check (status in ('pending','verified','suspended')),
  created_at timestamptz not null default now()
);
create table public.business_private (
  business_id uuid primary key references public.businesses(id) on delete cascade,
  phone text not null,
  registration_number text,
  email text not null
);
create table public.platform_admins (user_id uuid primary key references auth.users(id) on delete cascade);

create table public.collection_requests (
  id uuid primary key default gen_random_uuid(),
  ref bigint generated always as identity,
  seller_id uuid not null references public.businesses(id),
  litres numeric(10,2) not null check (litres > 0),
  condition text not null check (condition in ('Unfiltered','Filtered','Other')),
  frequency text not null check (frequency in ('Once-off','Weekly','Fortnightly','Monthly')),
  preferred_date date,
  town text not null,
  province text not null,
  notes text check (char_length(notes) <= 500),
  status text not null default 'open' check (status in ('open','accepted','measured','completed','disputed','cancelled')),
  accepted_offer_id uuid,
  created_at timestamptz not null default now()
);
create table public.request_addresses (
  request_id uuid primary key references public.collection_requests(id) on delete cascade,
  address text not null
);
create table public.offers (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.collection_requests(id),
  buyer_id uuid not null references public.businesses(id),
  price_per_litre numeric(10,2) not null check (price_per_litre > 0),
  currency text not null default 'ZAR',
  collection_date date not null,
  terms text not null check (char_length(terms) between 1 and 500),
  expires_at timestamptz not null,
  status text not null default 'pending' check (status in ('pending','accepted','declined')),
  created_at timestamptz not null default now()
);
create unique index one_pending_offer on public.offers(request_id, buyer_id) where status = 'pending';
alter table public.collection_requests add foreign key (accepted_offer_id) references public.offers(id);

create table public.collections (
  request_id uuid primary key references public.collection_requests(id),
  buyer_id uuid not null references public.businesses(id),
  actual_litres numeric(10,2) not null check (actual_litres > 0),
  measured_at timestamptz not null default now(),
  confirmed_at timestamptz,
  dispute_reason text,
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid','paid'))
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  supplier_id uuid not null references public.businesses(id),
  brand text not null,
  name text not null,
  pack_litres numeric(10,2) not null check (pack_litres > 0),
  price numeric(12,2) not null check (price > 0),
  currency text not null default 'ZAR',
  vat_included boolean not null,
  delivery_fee numeric(12,2) not null default 0 check (delivery_fee >= 0),
  min_qty int not null default 1 check (min_qty >= 1),
  stock int not null default 0 check (stock >= 0),
  discount_percent numeric(5,2) not null default 0 check (discount_percent between 0 and 90),
  discount_requires_sale boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  ref bigint generated always as identity,
  customer_id uuid not null references public.businesses(id),
  supplier_id uuid not null references public.businesses(id),
  product_id uuid not null references public.products(id),
  product_label text not null,
  quantity int not null check (quantity > 0),
  unit_price numeric(12,2) not null,
  discount_percent numeric(5,2) not null,
  delivery_fee numeric(12,2) not null,
  total numeric(12,2) not null,
  currency text not null default 'ZAR',
  vat_included boolean not null,
  delivery_address text not null,
  status text not null default 'placed' check (status in ('placed','accepted','declined','delivered','received','cancelled')),
  created_at timestamptz not null default now()
);
create table public.audit_log (
  id bigint generated always as identity primary key,
  actor uuid,
  action text not null,
  entity_id uuid,
  details jsonb,
  at timestamptz not null default now()
);
create index on public.collection_requests(seller_id);
create index on public.collection_requests(status);
create index on public.collection_requests(accepted_offer_id);
create index on public.offers(request_id);
create index on public.offers(buyer_id);
create index on public.collections(buyer_id);
create index on public.products(supplier_id);
create index on public.orders(customer_id);
create index on public.orders(supplier_id);
create index on public.orders(product_id);

-- Helpers (not exposed through the API)
create function private.my_business() returns uuid language sql stable security definer set search_path = '' as
$$ select id from public.businesses where owner_id = (select auth.uid()) $$;
create function private.is_admin() returns boolean language sql stable security definer set search_path = '' as
$$ select exists(select 1 from public.platform_admins where user_id = (select auth.uid())) $$;
create function private.has_role(r text) returns boolean language sql stable security definer set search_path = '' as
$$ select exists(select 1 from public.businesses where owner_id = (select auth.uid()) and status = 'verified' and r = any(roles)) $$;
create function private.is_seller_of(req uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select exists(select 1 from public.collection_requests where id = req and seller_id = private.my_business()) $$;
create function private.is_accepted_buyer(req uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select exists(select 1 from public.collection_requests r join public.offers o on o.id = r.accepted_offer_id where r.id = req and o.buyer_id = private.my_business()) $$;
create function private.has_offered(req uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select exists(select 1 from public.offers where request_id = req and buyer_id = private.my_business()) $$;
create function private.require_role(r text) returns uuid language plpgsql security definer set search_path = '' as
$$ begin
  if not private.has_role(r) then raise exception 'Your business must be verified and have the % role', r; end if;
  return private.my_business();
end $$;
create function private.log(a text, e uuid, d jsonb default null) returns void language sql security definer set search_path = '' as
$$ insert into public.audit_log(actor, action, entity_id, details) values ((select auth.uid()), a, e, d) $$;

-- Row security: the app may only read; every change goes through the functions below
do $$ declare t text; begin
  foreach t in array array['businesses','business_private','platform_admins','collection_requests','request_addresses','offers','collections','products','orders','audit_log'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
  end loop;
end $$;

create policy read_businesses on public.businesses for select to authenticated using (status = 'verified' or owner_id = (select auth.uid()) or private.is_admin());
create policy read_private on public.business_private for select to authenticated using (business_id = private.my_business() or private.is_admin());
create policy read_admin_self on public.platform_admins for select to authenticated using (user_id = (select auth.uid()));
create policy read_requests on public.collection_requests for select to authenticated using (
  seller_id = private.my_business() or private.is_admin() or (status = 'open' and private.has_role('buyer')) or private.has_offered(id));
create policy read_addresses on public.request_addresses for select to authenticated using (
  private.is_seller_of(request_id) or private.is_accepted_buyer(request_id) or private.is_admin());
create policy read_offers on public.offers for select to authenticated using (
  buyer_id = private.my_business() or private.is_seller_of(request_id) or private.is_admin());
create policy read_collections on public.collections for select to authenticated using (
  buyer_id = private.my_business() or private.is_seller_of(request_id) or private.is_admin());
create policy read_products on public.products for select to authenticated using (active or supplier_id = private.my_business() or private.is_admin());
create policy read_orders on public.orders for select to authenticated using (
  customer_id = private.my_business() or supplier_id = private.my_business() or private.is_admin());
create policy read_audit on public.audit_log for select to authenticated using (private.is_admin());

-- Actions
create function public.save_business(p_name text, p_town text, p_province text, p_roles text[], p_phone text, p_reg text, p_min_litres numeric)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_email text;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if coalesce(trim(p_phone),'') = '' then raise exception 'Phone number is required'; end if;
  select email into v_email from auth.users where id = auth.uid();
  -- a change of business name or registration number sends a verified business back for review
  update public.businesses b set
    status = case when b.status = 'verified' and (b.name <> trim(p_name)
      or coalesce((select registration_number from public.business_private where business_id = b.id),'') <> coalesce(trim(p_reg),'')
      or not (p_roles <@ b.roles)) then 'pending' else b.status end,
    name = trim(p_name), town = trim(p_town), province = p_province, roles = p_roles, min_litres = coalesce(p_min_litres,0)
  where b.owner_id = auth.uid() returning id into v_id;
  if v_id is null then
    insert into public.businesses(owner_id,name,town,province,roles,min_litres)
    values (auth.uid(), trim(p_name), trim(p_town), p_province, p_roles, coalesce(p_min_litres,0)) returning id into v_id;
  end if;
  insert into public.business_private values (v_id, trim(p_phone), trim(p_reg), v_email)
  on conflict (business_id) do update set phone = excluded.phone, registration_number = excluded.registration_number, email = excluded.email;
  perform private.log('business_saved', v_id);
  return v_id;
end $$;

create function public.set_business_status(p_id uuid, p_status text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'Administrators only'; end if;
  update public.businesses set status = p_status where id = p_id;
  perform private.log('business_status', p_id, jsonb_build_object('status', p_status));
end $$;

create function public.create_request(p_litres numeric, p_condition text, p_frequency text, p_date date, p_town text, p_province text, p_address text, p_notes text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare me uuid := private.require_role('seller'); v_id uuid;
begin
  if coalesce(trim(p_address),'') = '' then raise exception 'Collection address is required'; end if;
  insert into public.collection_requests(seller_id,litres,condition,frequency,preferred_date,town,province,notes)
  values (me,p_litres,p_condition,p_frequency,p_date,trim(p_town),p_province,p_notes) returning id into v_id;
  insert into public.request_addresses values (v_id, trim(p_address));
  perform private.log('request_created', v_id);
  return v_id;
end $$;

create function public.cancel_request(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := private.require_role('seller');
begin
  update public.collection_requests set status = 'cancelled' where id = p_id and seller_id = me and status = 'open';
  if not found then raise exception 'Only your own open request can be cancelled'; end if;
  update public.offers set status = 'declined' where request_id = p_id and status = 'pending';
  perform private.log('request_cancelled', p_id);
end $$;

create function public.make_offer(p_request uuid, p_price numeric, p_date date, p_terms text, p_valid_days int)
returns uuid language plpgsql security definer set search_path = '' as $$
declare me uuid := private.require_role('buyer'); v_id uuid; r public.collection_requests;
begin
  select * into r from public.collection_requests where id = p_request for update;
  if r.id is null or r.status <> 'open' then raise exception 'This request is no longer open'; end if;
  if r.seller_id = me then raise exception 'You cannot make an offer on your own request'; end if;
  if p_valid_days is null or p_valid_days not between 1 and 30 then raise exception 'Offer validity must be 1 to 30 days'; end if;
  -- a new offer replaces this buyer's earlier pending one
  update public.offers set status = 'declined' where request_id = p_request and buyer_id = me and status = 'pending';
  insert into public.offers(request_id,buyer_id,price_per_litre,collection_date,terms,expires_at)
  values (p_request,me,p_price,p_date,trim(p_terms), now() + make_interval(days => p_valid_days)) returning id into v_id;
  perform private.log('offer_made', v_id, jsonb_build_object('price', p_price));
  return v_id;
end $$;

create function public.accept_offer(p_offer uuid) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := private.require_role('seller'); o public.offers; r public.collection_requests;
begin
  select * into o from public.offers where id = p_offer;
  select * into r from public.collection_requests where id = o.request_id for update;
  if r.id is null or r.seller_id <> me then raise exception 'Offer not found'; end if;
  select * into o from public.offers where id = p_offer;
  if r.status <> 'open' or o.status <> 'pending' then raise exception 'This offer can no longer be accepted'; end if;
  if o.expires_at < now() then raise exception 'This offer has expired'; end if;
  if not exists (select 1 from public.businesses where id = o.buyer_id and status = 'verified') then raise exception 'This buyer is not currently verified'; end if;
  update public.offers set status = case when id = p_offer then 'accepted' else 'declined' end where request_id = r.id and status = 'pending';
  update public.collection_requests set status = 'accepted', accepted_offer_id = p_offer where id = r.id;
  perform private.log('offer_accepted', p_offer, jsonb_build_object('price', o.price_per_litre));
end $$;

create function public.record_collection(p_request uuid, p_litres numeric) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := private.require_role('buyer'); r public.collection_requests;
begin
  select * into r from public.collection_requests where id = p_request for update;
  if r.id is null or not private.is_accepted_buyer(p_request) then raise exception 'This collection is not assigned to you'; end if;
  if r.status not in ('accepted','measured','disputed') then raise exception 'The quantity can no longer be changed'; end if;
  insert into public.collections(request_id,buyer_id,actual_litres) values (p_request,me,p_litres)
  on conflict (request_id) do update set actual_litres = excluded.actual_litres, measured_at = now(), dispute_reason = null;
  update public.collection_requests set status = 'measured' where id = p_request;
  perform private.log('quantity_recorded', p_request, jsonb_build_object('litres', p_litres));
end $$;

create function public.review_collection(p_request uuid, p_confirm boolean, p_reason text) returns void language plpgsql security definer set search_path = '' as $$
declare r public.collection_requests;
begin
  select * into r from public.collection_requests where id = p_request for update;
  if r.id is null or r.seller_id is distinct from private.my_business() then raise exception 'Not your request'; end if;
  if r.status <> 'measured' then raise exception 'There is no quantity waiting for your review'; end if;
  if p_confirm then
    update public.collections set confirmed_at = now() where request_id = p_request;
    update public.collection_requests set status = 'completed' where id = p_request;
    perform private.log('quantity_confirmed', p_request);
  else
    if coalesce(trim(p_reason),'') = '' then raise exception 'Give a reason for the dispute'; end if;
    update public.collections set dispute_reason = trim(p_reason) where request_id = p_request;
    update public.collection_requests set status = 'disputed' where id = p_request;
    perform private.log('quantity_disputed', p_request, jsonb_build_object('reason', p_reason));
  end if;
end $$;

create function public.mark_paid(p_request uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_seller_of(p_request) then raise exception 'Only the seller can confirm payment'; end if;
  update public.collections set payment_status = 'paid' where request_id = p_request and confirmed_at is not null and payment_status = 'unpaid';
  if not found then raise exception 'Confirm the quantity first'; end if;
  perform private.log('payment_received', p_request);
end $$;

create function public.save_product(p_id uuid, p_brand text, p_name text, p_pack numeric, p_price numeric, p_vat boolean, p_fee numeric, p_min int, p_stock int, p_discount numeric, p_requires_sale boolean, p_active boolean)
returns uuid language plpgsql security definer set search_path = '' as $$
declare me uuid := private.require_role('supplier'); v_id uuid;
begin
  if coalesce(trim(p_brand),'') = '' or coalesce(trim(p_name),'') = '' then raise exception 'Brand and product name are required'; end if;
  if p_id is null then
    insert into public.products(supplier_id,brand,name,pack_litres,price,vat_included,delivery_fee,min_qty,stock,discount_percent,discount_requires_sale,active)
    values (me,trim(p_brand),trim(p_name),p_pack,p_price,p_vat,p_fee,p_min,p_stock,p_discount,p_requires_sale,p_active) returning id into v_id;
  else
    update public.products set brand=trim(p_brand), name=trim(p_name), pack_litres=p_pack, price=p_price, vat_included=p_vat, delivery_fee=p_fee,
      min_qty=p_min, stock=p_stock, discount_percent=p_discount, discount_requires_sale=p_requires_sale, active=p_active
    where id = p_id and supplier_id = me returning id into v_id;
    if v_id is null then raise exception 'Product not found'; end if;
  end if;
  perform private.log('product_saved', v_id, jsonb_build_object('price', p_price, 'stock', p_stock, 'discount', p_discount));
  return v_id;
end $$;

create function public.place_order(p_product uuid, p_qty int, p_address text) returns uuid language plpgsql security definer set search_path = '' as $$
declare me uuid := private.require_role('customer'); p public.products; d numeric := 0; v_id uuid;
begin
  select * into p from public.products where id = p_product and active;
  if p.id is null or not exists (select 1 from public.businesses where id = p.supplier_id and status='verified') then raise exception 'Product not available'; end if;
  if p.supplier_id = me then raise exception 'You cannot order your own product'; end if;
  if p_qty < p.min_qty then raise exception 'The minimum order is %', p.min_qty; end if;
  if p_qty > p.stock then raise exception 'Only % in stock', p.stock; end if;
  if coalesce(trim(p_address),'') = '' then raise exception 'Delivery address is required'; end if;
  if not p.discount_requires_sale or exists (select 1 from public.collection_requests where seller_id = me and status = 'completed') then d := p.discount_percent; end if;
  insert into public.orders(customer_id,supplier_id,product_id,product_label,quantity,unit_price,discount_percent,delivery_fee,total,vat_included,delivery_address)
  values (me,p.supplier_id,p.id, p.brand || ' ' || p.name || ' (' || trim_scale(p.pack_litres) || ' L)', p_qty, p.price, d, p.delivery_fee,
    round(p.price * p_qty * (1 - d/100), 2) + p.delivery_fee, p.vat_included, trim(p_address)) returning id into v_id;
  perform private.log('order_placed', v_id);
  return v_id;
end $$;

create function public.update_order(p_order uuid, p_status text) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := private.my_business(); o public.orders;
begin
  select * into o from public.orders where id = p_order for update;
  if o.id is null or me is null or me not in (o.customer_id, o.supplier_id) then raise exception 'Order not found'; end if;
  if not exists (select 1 from public.businesses where id = me and status = 'verified') then raise exception 'Your business is not verified'; end if;
  if me = o.supplier_id and o.status = 'placed' and p_status = 'accepted' then
    update public.products set stock = stock - o.quantity where id = o.product_id and stock >= o.quantity;
    if not found then raise exception 'Not enough stock'; end if;
  elsif me = o.supplier_id and o.status = 'placed' and p_status = 'declined' then null;
  elsif me = o.supplier_id and o.status = 'accepted' and p_status = 'delivered' then null;
  elsif me = o.customer_id and o.status = 'delivered' and p_status = 'received' then null;
  elsif me = o.customer_id and o.status = 'placed' and p_status = 'cancelled' then null;
  else raise exception 'That change is not allowed';
  end if;
  update public.orders set status = p_status where id = p_order;
  perform private.log('order_status', p_order, jsonb_build_object('status', p_status));
end $$;

grant usage on schema private to authenticated;
revoke execute on all functions in schema private from public, anon;
grant execute on all functions in schema private to authenticated;
revoke execute on function private.log(text,uuid,jsonb) from authenticated;
do $$ declare f record; begin
  for f in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public'
    and p.proname in ('save_business','set_business_status','create_request','cancel_request','make_offer','accept_offer','record_collection','review_collection','mark_paid','save_product','place_order','update_order') loop
    execute format('revoke execute on function %s from public, anon', f.sig);
    execute format('grant execute on function %s to authenticated', f.sig);
  end loop;
end $$;
