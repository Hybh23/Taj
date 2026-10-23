-- ════════════════════════════════════════════════════════════════
-- تاج — الدوال (كل منطق الموقع هني)
-- نشغله بعد 01_tables.sql. ينفع نعاود نشغله في أي وقت بعد أي تعديل.
-- ════════════════════════════════════════════════════════════════
--
-- كل دالة security definer: تخدم بصلاحيات صاحب قاعدة البيانات، فتقدر توصل للجداول المقفولة.
-- عشان هكي:
--   - دوال المتجر (get_*, place_order) ترجع بس اللي يصلح للزبون يشوفه.
--   - دوال لوحة التحكم (admin_*) أول سطر فيها require_admin().
-- وفي آخر الملف نحدد مين يقدر ينادي كل دالة.
--
-- رسائل الأخطاء هني مفاتيح بالإنجليزي (زي 'phone_invalid')، والكلام العربي اللي يشوفه الزبون
-- في src/texts.ts تحت errors. باش نبدل رسالة، نبدلها هناك مش هني.

-- ════════════════ أدوات داخلية ════════════════

create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from admins where user_id = auth.uid());
$$;

create or replace function require_admin(p_owner_only boolean default false) returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (
    select 1 from admins where user_id = auth.uid() and (not p_owner_only or role = 'owner')
  ) then
    raise exception 'no_permission' using errcode = '42501';
  end if;
end $$;

-- سعر البيع: لو فيه تخفيض شغّال وأقل من السعر، ناخذه. ولا السعر العادي
create or replace function effective_price(p_price numeric, p_sale numeric, p_sale_ends timestamptz)
returns numeric language sql immutable as $$
  select case
    when p_sale is not null and p_sale < p_price and (p_sale_ends is null or p_sale_ends > now()) then p_sale
    else p_price end;
$$;

-- «اليوم» بتوقيت ليبيا
create or replace function ly_today() returns timestamptz language sql stable as $$
  select date_trunc('day', now() at time zone 'Africa/Tripoli') at time zone 'Africa/Tripoli';
$$;

-- الكمية اللي ينفع نبيعوها من كل خيار: الدفعات اللي فيها بضاعة وصلاحيتها ما خلصتش
create or replace view v_variant_stock as
select v.id as variant_id,
       coalesce(sum(b.quantity) filter (where b.quantity > 0 and (b.expires_at is null or b.expires_at > current_date)), 0)::int as qty
from product_variants v
left join stock_batches b on b.variant_id = v.id
group by v.id;

-- بطاقة المنتج في القوائم: أرخص خيار متوفر، الصورة الأولى، متوفر ولا لا
create or replace view v_cards as
with vs as (
  select v.id, v.product_id, v.price, v.sort_order,
         effective_price(v.price, v.sale_price, v.sale_ends_at) as eff, s.qty
  from product_variants v join v_variant_stock s on s.variant_id = v.id
)
select p.id, p.slug, p.name, b.name as brand, p.category_id, c.parent_id as parent_category_id,
       p.status, p.is_featured, p.created_at, p.tags, p.description,
       (select i.url from product_images i where i.product_id = p.id order by i.sort_order limit 1) as image,
       coalesce(best.eff, 0) as price,
       case when best.eff < best.price then best.price end as compare_at,
       exists (select 1 from vs where vs.product_id = p.id and vs.qty > 0) as in_stock,
       (select case when count(*) = 1 then (array_agg(vs.id))[1] end from vs where vs.product_id = p.id) as single_variant_id,
       p.created_at > now() - interval '21 days' as is_new,
       p.brand_id
from products p
join categories c on c.id = p.category_id
left join brands b on b.id = p.brand_id
left join lateral (
  select vs.eff, vs.price from vs where vs.product_id = p.id
  order by (vs.qty > 0) desc, vs.eff asc limit 1
) best on true;

create or replace function card_json(c v_cards) returns jsonb language sql stable as $$
  select jsonb_build_object(
    'id', c.id, 'slug', c.slug, 'name', c.name, 'brand', c.brand, 'image', c.image,
    'price', c.price, 'compareAt', c.compare_at, 'inStock', c.in_stock,
    'singleVariantId', c.single_variant_id, 'isNew', c.is_new);
$$;

-- يحول رقم الموبايل الليبي لصيغة وحدة (2189XXXXXXXX). لو مش صحيح يرجع null
create or replace function normalize_ly_phone(p text) returns text language plpgsql immutable as $$
declare d text := regexp_replace(coalesce(p, ''), '\D', '', 'g');
begin
  d := regexp_replace(d, '^00', '');
  if d like '218%' then d := substr(d, 4); end if;
  d := regexp_replace(d, '^0', '');
  -- 091 لين 094 بس، ما فيش موبايل ليبي يبدا بـ 095. نفس القاعدة في src/lib/libyan-phone.ts
  if d ~ '^9[1-4][0-9]{7}$' then return '218' || d; end if;
  return null;
end $$;

create or replace function slugify(p text) returns text language sql immutable as $$
  select coalesce(nullif(trim(both '-' from regexp_replace(lower(trim(coalesce(p, ''))), '[^[:alnum:]]+', '-', 'g')), ''),
                  substr(md5(random()::text), 1, 6));
$$;

-- ════════════════ المتجر (للزبائن) ════════════════

create or replace function get_settings() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_object_agg(key, value), '{}'::jsonb) from settings;
$$;

create or replace function get_home() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'banners', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'title', title, 'subtitle', subtitle,
                  'image', image, 'link', link, 'bgColor', bg_color) order by sort_order), '[]')
                from banners where is_active),
    'categories', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name, 'slug', slug, 'image', image)
                  order by sort_order), '[]') from categories where parent_id is null and is_active),
    'featured', (select coalesce(jsonb_agg(card_json(c) order by c.in_stock desc, c.created_at desc), '[]')
                 from (select * from v_cards where status = 'active' and is_featured order by in_stock desc, created_at desc limit 8) c),
    'latest', (select coalesce(jsonb_agg(card_json(c) order by c.in_stock desc, c.created_at desc), '[]')
               from (select * from v_cards where status = 'active' order by created_at desc limit 12) c),
    -- العروض: بس اللي فيها بضاعة، والتخفيض الأكبر أول
    'offers', (select coalesce(jsonb_agg(card_json(c) order by c.compare_at - c.price desc), '[]')
               from (select * from v_cards where status = 'active' and compare_at is not null and in_stock
                     order by (compare_at - price) / compare_at desc limit 8) c)
  );
$$;

create or replace function get_categories_tree() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'slug', c.slug, 'image', c.image,
           'children', (select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'name', s.name, 'slug', s.slug)
                         order by s.sort_order), '[]') from categories s where s.parent_id = c.id and s.is_active))
         order by c.sort_order), '[]')
  from categories c where c.parent_id is null and c.is_active;
$$;

create or replace function get_category(p_slug text, p_sort text default 'new') returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare cat categories; par categories;
begin
  select * into cat from categories where slug = p_slug and is_active;
  if not found then return null; end if;
  if cat.parent_id is not null then select * into par from categories where id = cat.parent_id; end if;
  return jsonb_build_object(
    'category', jsonb_build_object('id', cat.id, 'name', cat.name, 'slug', cat.slug),
    'parent', case when par.id is null then null else jsonb_build_object('name', par.name, 'slug', par.slug) end,
    -- الأقسام اللي تطلع كأزرار فوق المنتجات
    'siblings', (select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'name', s.name, 'slug', s.slug) order by s.sort_order), '[]')
                 from categories s where s.is_active and s.parent_id = coalesce(cat.parent_id, cat.id)),
    -- القسم الرئيسي يعرض منتجاته ومنتجات الأقسام اللي تحته
    'products', (select coalesce(jsonb_agg(card_json(c) order by c.in_stock desc,
                   case when p_sort = 'name' then c.name end, c.created_at desc), '[]')
                 from v_cards c where c.status = 'active' and (c.category_id = cat.id or c.parent_category_id = cat.id))
  );
end $$;

create or replace function get_product(p_slug text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare p products; cat categories; par categories; br brands;
begin
  select * into p from products where slug = p_slug and status = 'active';
  if not found then return null; end if;
  select * into cat from categories where id = p.category_id;
  if cat.parent_id is not null then select * into par from categories where id = cat.parent_id; end if;
  if p.brand_id is not null then select * into br from brands where id = p.brand_id; end if;
  return jsonb_build_object(
    'id', p.id, 'name', p.name, 'slug', p.slug, 'description', p.description, 'brand', br.name,
    'category', jsonb_build_object('name', cat.name, 'slug', cat.slug),
    'parent', case when par.id is null then null else jsonb_build_object('name', par.name, 'slug', par.slug) end,
    'images', (select coalesce(jsonb_agg(url order by sort_order), '[]') from product_images where product_id = p.id),
    'variants', (select coalesce(jsonb_agg(jsonb_build_object(
                    'id', v.id, 'name', v.name,
                    'price', effective_price(v.price, v.sale_price, v.sale_ends_at),
                    'compareAt', case when effective_price(v.price, v.sale_price, v.sale_ends_at) < v.price then v.price end,
                    'stock', least(s.qty, 20)) order by v.sort_order), '[]')
                 from product_variants v join v_variant_stock s on s.variant_id = v.id where v.product_id = p.id),
    -- «ممكن يعجبك»: نفس القسم أول، بعدها نفس الماركة، بعدها نفس القسم الرئيسي. المتوفر قبل الخالص
    'related', (select coalesce(jsonb_agg(card_json(r.c) order by (r.c).in_stock desc, r.rk, (r.c).created_at desc), '[]') from (
                  select c, case when c.category_id = p.category_id then 1
                                 when c.brand_id = p.brand_id then 2 else 3 end as rk
                  from v_cards c
                  where c.status = 'active' and c.id <> p.id
                    and (c.category_id = p.category_id or c.brand_id = p.brand_id
                         or coalesce(c.parent_category_id, c.category_id) = coalesce(cat.parent_id, cat.id))
                  order by c.in_stock desc, rk, c.created_at desc limit 8) r),
    'rating', (select jsonb_build_object('avg', round(avg(rating), 1), 'count', count(*))
               from reviews where product_id = p.id and is_approved),
    'reviews', (select coalesce(jsonb_agg(jsonb_build_object('name', name, 'rating', rating, 'body', body,
                  'createdAt', created_at) order by created_at desc), '[]')
                from (select * from reviews where product_id = p.id and is_approved order by created_at desc limit 30) r)
  );
end $$;

-- صفحة العروض: كل منتج عليه تخفيض شغّال
create or replace function get_offers() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(card_json(c) order by c.in_stock desc, (c.compare_at - c.price) / c.compare_at desc), '[]')
  from v_cards c where c.status = 'active' and c.compare_at is not null;
$$;

-- المفضلة: محفوظة في موبايل الزبون كأرقام منتجات، وهذي تجيب بطاقاتها بنفس الترتيب
create or replace function get_cards(p_ids uuid[]) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(card_json(c) order by array_position(p_ids, c.id)), '[]')
  from v_cards c where c.status = 'active' and c.id = any (p_ids[1:100]);
$$;

-- للـ sitemap (الـ Worker يناديها باش Google يلقى كل المنتجات والأقسام)
create or replace function get_sitemap() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'products', (select coalesce(jsonb_agg(jsonb_build_object('slug', slug, 'updatedAt', updated_at)), '[]')
                 from products where status = 'active'),
    'categories', (select coalesce(jsonb_agg(slug), '[]') from categories where is_active));
$$;

create or replace function search_products(p_q text) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(card_json(c) order by c.in_stock desc, c.created_at desc), '[]')
  from (
    select * from v_cards c where c.status = 'active' and (
      coalesce(trim(p_q), '') = ''
      or c.name ilike '%' || trim(p_q) || '%'
      or c.description ilike '%' || trim(p_q) || '%'
      or c.brand ilike '%' || trim(p_q) || '%'
      or trim(p_q) = any (c.tags)
      or exists (select 1 from product_variants v where v.product_id = c.id and (v.sku = trim(p_q) or v.barcode = trim(p_q))))
    order by c.in_stock desc, c.created_at desc limit 120
  ) c;
$$;

-- صفحة السلة تناديها باش تجيب الأسعار والكميات الحالية
create or replace function get_cart(p_variant_ids uuid[]) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'variantId', v.id, 'available', p.status = 'active' and s.qty > 0, 'stock', s.qty,
    'price', effective_price(v.price, v.sale_price, v.sale_ends_at),
    'productName', p.name, 'variantName', v.name, 'slug', p.slug,
    'image', (select url from product_images i where i.product_id = p.id order by sort_order limit 1))), '[]')
  from product_variants v join products p on p.id = v.product_id join v_variant_stock s on s.variant_id = v.id
  where v.id = any (p_variant_ids[1:100]);
$$;

create or replace function get_delivery() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('name', r.name, 'cities',
           (select jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'fee', c.delivery_fee, 'time', c.delivery_time)
                    order by c.sort_order, c.name)
            from cities c where c.region_id = r.id and c.is_active)) order by r.sort_order), '[]')
  from regions r where exists (select 1 from cities c where c.region_id = r.id and c.is_active);
$$;

-- قلب المتجر: يسجل الطلب ويخصم من المخزون في نفس اللحظة. لو أي حاجة فشلت، ولا شي يتسجل.
-- الأسعار ناخذها من قاعدة البيانات، مش من المتصفح (المتصفح ممكن يتلاعب بيها).
create or replace function place_order(
  p_customer_name text, p_phone text, p_city_id uuid, p_address text,
  p_notes text, p_payment_method text, p_items jsonb
) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  v_city cities;
  v_phone text := normalize_ly_phone(p_phone);
  v_order_id uuid; v_number int; v_token uuid;
  v_line record; v_var record; v_batch record; v_item_id uuid;
  v_remaining int; v_take int; v_cost numeric; v_cost_known boolean;
  v_subtotal numeric := 0;
begin
  if length(trim(coalesce(p_customer_name, ''))) < 2 then raise exception 'name_required'; end if;
  if v_phone is null then raise exception 'phone_invalid'; end if;
  if length(trim(coalesce(p_address, ''))) < 4 then raise exception 'address_required'; end if;
  if p_payment_method is distinct from 'cod' then raise exception 'payment_unavailable'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then raise exception 'cart_empty'; end if;

  select * into v_city from cities where id = p_city_id and is_active;
  if not found then raise exception 'city_required'; end if;

  insert into orders (customer_name, phone, city_id, city_name, address, notes, payment_method, subtotal, delivery_fee, total)
  values (left(trim(p_customer_name), 80), v_phone, v_city.id, v_city.name, left(trim(p_address), 300),
          left(trim(coalesce(p_notes, '')), 500), 'cod', 0, v_city.delivery_fee, 0)
  returning id, number, public_token into v_order_id, v_number, v_token;

  for v_line in
    select (e ->> 'variantId')::uuid as variant_id, sum((e ->> 'quantity')::int) as qty
    from jsonb_array_elements(p_items) e group by 1
  loop
    if v_line.qty is null or v_line.qty < 1 or v_line.qty > 20 then raise exception 'quantity_invalid'; end if;

    select v.id, v.name, p.name as product_name, effective_price(v.price, v.sale_price, v.sale_ends_at) as price
      into v_var
    from product_variants v join products p on p.id = v.product_id
    where v.id = v_line.variant_id and p.status = 'active';
    if not found then raise exception 'product_unavailable'; end if;

    insert into order_items (order_id, variant_id, product_name, variant_name, unit_price, quantity)
    values (v_order_id, v_var.id, v_var.product_name, v_var.name, v_var.price, v_line.qty)
    returning id into v_item_id;

    v_remaining := v_line.qty; v_cost := 0; v_cost_known := true;
    -- نخصم من الأقرب صلاحية. "for update" تقفل الدفعات لين الطلب يكمل،
    -- فلو زبونين اشتروا آخر حبة في نفس اللحظة، واحد بس يكمل
    for v_batch in
      select id, quantity, cost_price from stock_batches
      where variant_id = v_var.id and quantity > 0 and (expires_at is null or expires_at > current_date)
      order by expires_at asc nulls last, received_at asc
      for update
    loop
      exit when v_remaining = 0;
      v_take := least(v_batch.quantity, v_remaining);
      update stock_batches set quantity = quantity - v_take where id = v_batch.id;
      insert into order_allocations (order_item_id, batch_id, quantity) values (v_item_id, v_batch.id, v_take);
      if v_batch.cost_price is null then v_cost_known := false;
      else v_cost := v_cost + v_batch.cost_price * v_take; end if;
      v_remaining := v_remaining - v_take;
    end loop;

    if v_remaining > 0 then
      raise exception 'not_enough_stock:%',
        v_var.product_name || case when v_var.name <> '' then ' (' || v_var.name || ')' else '' end;
    end if;

    update order_items set unit_cost = case when v_cost_known then round(v_cost / v_line.qty, 2) end
    where id = v_item_id;
    v_subtotal := v_subtotal + v_var.price * v_line.qty;
  end loop;

  update orders set subtotal = v_subtotal, total = v_subtotal + delivery_fee where id = v_order_id;
  return jsonb_build_object('token', v_token, 'number', v_number);
end $$;

create or replace function get_order(p_token uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'number', o.number, 'status', o.status, 'paymentMethod', o.payment_method, 'createdAt', o.created_at,
    'cityName', o.city_name, 'deliveryFee', o.delivery_fee, 'total', o.total,
    'items', (select jsonb_agg(jsonb_build_object('productName', i.product_name, 'variantName', i.variant_name,
                'unitPrice', i.unit_price, 'quantity', i.quantity,
                'productId', p.id, 'slug', p.slug, 'image',
                (select url from product_images m where m.product_id = p.id order by sort_order limit 1),
                'reviewed', exists (select 1 from reviews r where r.order_id = o.id and r.product_id = p.id)))
              from order_items i
              left join product_variants v on v.id = i.variant_id
              left join products p on p.id = v.product_id
              where i.order_id = o.id))
  from orders o where o.public_token = p_token;
$$;

-- «طلباتي»: الطلبات اللي تدارت من الموبايل هذا (أرقامها السرية محفوظة فيه).
-- ما درتهاش برقم الهاتف، لأن أي حد يعرف رقمك كان بيشوف طلباتك.
create or replace function get_my_orders(p_tokens uuid[]) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('token', o.public_token, 'number', o.number, 'status', o.status,
           'total', o.total, 'createdAt', o.created_at,
           'itemCount', (select sum(quantity) from order_items i where i.order_id = o.id)) order by o.created_at desc), '[]')
  from orders o where o.public_token = any (p_tokens[1:50]);
$$;

-- تقييم من صفحة الطلب: الطلب لازم يكون تسلّم وفيه المنتج هذا
create or replace function submit_review(p_token uuid, p_product_id uuid, p_rating int, p_body text) returns void
language plpgsql volatile security definer set search_path = public as $$
declare o orders;
begin
  select * into o from orders where public_token = p_token;
  if not found or o.status <> 'delivered' then raise exception 'review_not_allowed'; end if;
  if not exists (select 1 from order_items i join product_variants v on v.id = i.variant_id
                 where i.order_id = o.id and v.product_id = p_product_id) then
    raise exception 'review_not_allowed';
  end if;
  if p_rating is null or p_rating not between 1 and 5 then raise exception 'review_rating_required'; end if;
  insert into reviews (product_id, order_id, name, rating, body)
  values (p_product_id, o.id, split_part(trim(o.customer_name), ' ', 1), p_rating, left(trim(coalesce(p_body, '')), 1000));
exception when unique_violation then raise exception 'review_exists';
end $$;

-- «خبروني لما يتوفر» على منتج خالص
create or replace function request_stock(p_variant_id uuid, p_phone text) returns void
language plpgsql volatile security definer set search_path = public as $$
declare v_phone text := normalize_ly_phone(p_phone);
begin
  if v_phone is null then raise exception 'phone_invalid'; end if;
  if not exists (select 1 from product_variants v join products p on p.id = v.product_id
                 where v.id = p_variant_id and p.status = 'active') then
    raise exception 'product_unavailable';
  end if;
  insert into stock_requests (variant_id, phone) values (p_variant_id, v_phone)
  on conflict (variant_id, phone) where notified_at is null do nothing;
end $$;

-- ════════════════ لوحة التحكم ════════════════

create or replace function admin_me() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('name', name, 'role', role) from admins where user_id = auth.uid();
$$;

-- ─── الرئيسية ───
create or replace function admin_dashboard() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare d30 timestamptz := ly_today() - interval '29 days';
begin
  perform require_admin();
  return jsonb_build_object(
    'newOrders', (select count(*) from orders where status = 'new'),
    'today', (select coalesce(sum(subtotal), 0) from orders where created_at >= ly_today()
              and status not in ('cancelled', 'returned')),
    'month', (select coalesce(sum(subtotal), 0) from orders where created_at >= d30 and status not in ('cancelled', 'returned')),
    'monthOrders', (select count(*) from orders where created_at >= d30 and status not in ('cancelled', 'returned')),
    'monthProfit', (select coalesce(sum((i.unit_price - i.unit_cost) * i.quantity), 0) from order_items i
                    join orders o on o.id = i.order_id
                    where o.created_at >= d30 and o.status not in ('cancelled', 'returned') and i.unit_cost is not null),
    'expiringSoon', (select count(*) from stock_batches where quantity > 0 and expires_at > current_date
                     and expires_at <= current_date + 60),
    'expired', (select count(*) from stock_batches where quantity > 0 and expires_at <= current_date),
    'lowStock', (select count(*) from product_variants v join products p on p.id = v.product_id
                 join v_variant_stock s on s.variant_id = v.id where p.status = 'active' and s.qty <= p.low_stock_threshold),
    'recent', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'number', number, 'customerName', customer_name,
                 'cityName', city_name, 'total', total, 'status', status, 'createdAt', created_at) order by created_at desc), '[]')
               from (select * from orders order by created_at desc limit 8) o),
    -- التنبيهات: الحاجات اللي تحتاج نتصرفوا فيها توا
    'alerts', jsonb_build_object(
      'expiring', (select coalesce(jsonb_agg(jsonb_build_object('productId', p.id, 'name', p.name, 'variantName', v.name,
                     'quantity', b.quantity, 'daysLeft', b.expires_at - current_date) order by b.expires_at), '[]')
                   from (select * from stock_batches where quantity > 0 and expires_at > current_date
                         and expires_at <= current_date + 30 order by expires_at limit 6) b
                   join product_variants v on v.id = b.variant_id join products p on p.id = v.product_id),
      'low', (select coalesce(jsonb_agg(jsonb_build_object('productId', x.product_id, 'name', x.name,
                'variantName', x.variant_name, 'qty', x.qty) order by x.qty), '[]')
              from (select p.id as product_id, p.name, v.name as variant_name, s.qty
                    from product_variants v join products p on p.id = v.product_id join v_variant_stock s on s.variant_id = v.id
                    where p.status = 'active' and s.qty <= p.low_stock_threshold order by s.qty limit 6) x),
      -- زبائن يستنوا منتج رجع توا متوفر = لازم نكلموهم
      'waitingReady', (select count(*) from stock_requests r join v_variant_stock s on s.variant_id = r.variant_id
                       where r.notified_at is null and s.qty > 0),
      'pendingReviews', (select count(*) from reviews where not is_approved))
  );
end $$;

-- ─── الطلبات ───
create or replace function admin_orders(p_status text default null, p_q text default null) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare q text := nullif(trim(coalesce(p_q, '')), '');
begin
  perform require_admin();
  return jsonb_build_object(
    'counts', (select coalesce(jsonb_object_agg(status, n), '{}') from (select status, count(*) n from orders group by status) x),
    'orders', (select coalesce(jsonb_agg(jsonb_build_object('id', o.id, 'number', o.number, 'customerName', o.customer_name,
                 'phone', o.phone, 'cityName', o.city_name, 'total', o.total, 'status', o.status,
                 'paymentMethod', o.payment_method, 'createdAt', o.created_at,
                 'itemCount', (select count(*) from order_items i where i.order_id = o.id)) order by o.created_at desc), '[]')
               from (select * from orders o
                     where (p_status is null or o.status = p_status)
                       and (q is null or o.customer_name ilike '%' || q || '%'
                            or o.phone like '%' || regexp_replace(regexp_replace(q, '\D', '', 'g'), '^0', '') || '%'
                            or o.number::text = replace(q, '#', ''))
                     order by o.created_at desc limit 200) o)
  );
end $$;

create or replace function admin_order(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform require_admin();
  return (select to_jsonb(o) || jsonb_build_object(
      'items', (select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'productName', i.product_name,
                  'variantName', i.variant_name, 'unitPrice', i.unit_price, 'quantity', i.quantity,
                  'productId', (select v.product_id from product_variants v where v.id = i.variant_id))), '[]')
                from order_items i where i.order_id = o.id))
    from orders o where o.id = p_id);
end $$;

-- لو الطلب تلغى أو ترجّع، الكميات ترجع لنفس الدفعات اللي انخصمت منها
create or replace function admin_update_order(p_id uuid, p_status text, p_payment_status text, p_admin_note text)
returns void language plpgsql volatile security definer set search_path = public as $$
declare cur text; releasing text[] := array['cancelled', 'returned'];
begin
  perform require_admin();
  select status into cur from orders where id = p_id for update;
  if not found then raise exception 'order_not_found'; end if;
  if cur = any (releasing) and not (p_status = any (releasing)) then
    raise exception 'order_cannot_reactivate';
  end if;
  if not (cur = any (releasing)) and p_status = any (releasing) then
    update stock_batches b set quantity = b.quantity + a.quantity
    from order_allocations a join order_items i on i.id = a.order_item_id
    where i.order_id = p_id and a.batch_id = b.id;
    delete from order_allocations a using order_items i where i.id = a.order_item_id and i.order_id = p_id;
  end if;
  update orders set status = p_status, payment_status = p_payment_status,
         admin_note = left(coalesce(p_admin_note, ''), 2000), updated_at = now()
  where id = p_id;
end $$;

-- ─── المنتجات ───
create or replace function admin_form_options() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform require_admin();
  return jsonb_build_object(
    'categories', (select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name,
                     'children', (select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'name', s.name) order by s.sort_order), '[]')
                                  from categories s where s.parent_id = c.id)) order by c.sort_order), '[]')
                   from categories c where c.parent_id is null),
    'brands', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name) order by name), '[]') from brands)
  );
end $$;

create or replace function admin_products(p_q text default null, p_category uuid default null, p_status text default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare q text := nullif(trim(coalesce(p_q, '')), '');
begin
  perform require_admin();
  return (select coalesce(jsonb_agg(jsonb_build_object(
      'id', p.id, 'name', p.name, 'brand', b.name, 'category', c.name, 'status', p.status,
      'image', (select url from product_images i where i.product_id = p.id order by sort_order limit 1),
      'variantCount', (select count(*) from product_variants v where v.product_id = p.id),
      'minPrice', (select min(price) from product_variants v where v.product_id = p.id),
      'maxPrice', (select max(price) from product_variants v where v.product_id = p.id),
      'stock', (select coalesce(sum(s.qty), 0) from product_variants v join v_variant_stock s on s.variant_id = v.id where v.product_id = p.id),
      'lowStockThreshold', p.low_stock_threshold) order by p.created_at desc), '[]')
    from (select * from products order by created_at desc limit 300) p
    join categories c on c.id = p.category_id left join brands b on b.id = p.brand_id
    where (p_status is null or p.status = p_status)
      and (p_category is null or c.id = p_category or c.parent_id = p_category)
      and (q is null or p.name ilike '%' || q || '%' or b.name ilike '%' || q || '%'
           or exists (select 1 from product_variants v where v.product_id = p.id and (v.sku = q or v.barcode = q))));
end $$;

create or replace function admin_product(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform require_admin();
  return (select to_jsonb(p) || jsonb_build_object(
      'images', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'url', url) order by sort_order), '[]')
                 from product_images where product_id = p.id),
      'variants', (select coalesce(jsonb_agg(to_jsonb(v) || jsonb_build_object(
                     'batches', (select coalesce(jsonb_agg(to_jsonb(b) order by b.expires_at asc nulls last, b.received_at), '[]')
                                 from stock_batches b where b.variant_id = v.id)) order by v.sort_order), '[]')
                   from product_variants v where v.product_id = p.id))
    from products p where p.id = p_id);
end $$;

-- يحفظ المنتج كامل (جديد أو تعديل) مع خياراته. يرجع رقم المنتج.
-- p: {id?, name, slug?, description, categoryId, brandId?, newBrand?, status, isFeatured, tags[], lowStockThreshold,
--     variants: [{id?, name, price, salePrice?, saleEndsAt?, sku?, barcode?, stock?, expiresAt?, cost?}]}
create or replace function admin_save_product(p jsonb) returns uuid
language plpgsql volatile security definer set search_path = public as $$
declare
  v_id uuid := nullif(p ->> 'id', '')::uuid;
  v_brand uuid := nullif(p ->> 'brandId', '')::uuid;
  v_base text; v_slug text; i int := 1;
  v jsonb; v_keep uuid[] := '{}'; v_var_id uuid; v_order int := 0; v_stock int;
begin
  perform require_admin();
  if length(trim(coalesce(p ->> 'name', ''))) < 2 then raise exception 'product_name_required'; end if;
  if nullif(p ->> 'categoryId', '') is null then raise exception 'category_required'; end if;
  if jsonb_array_length(coalesce(p -> 'variants', '[]')) = 0 then raise exception 'variant_required'; end if;
  if (select count(distinct coalesce(x ->> 'name', '')) <> count(*) from jsonb_array_elements(p -> 'variants') x) then
    raise exception 'variant_duplicate';
  end if;

  if length(trim(coalesce(p ->> 'newBrand', ''))) > 0 then
    insert into brands (name) values (trim(p ->> 'newBrand')) on conflict (name) do update set name = excluded.name
    returning id into v_brand;
  end if;

  v_base := slugify(coalesce(nullif(trim(p ->> 'slug'), ''), p ->> 'name'));
  v_slug := v_base;
  while exists (select 1 from products where slug = v_slug and id is distinct from v_id) loop
    i := i + 1; v_slug := v_base || '-' || i;
  end loop;

  if v_id is null then
    insert into products (name, slug, description, category_id, brand_id, status, is_featured, tags, low_stock_threshold)
    values (trim(p ->> 'name'), v_slug, coalesce(p ->> 'description', ''), (p ->> 'categoryId')::uuid, v_brand,
            coalesce(p ->> 'status', 'active'), coalesce((p ->> 'isFeatured')::boolean, false),
            coalesce(array(select jsonb_array_elements_text(p -> 'tags')), '{}'),
            coalesce((p ->> 'lowStockThreshold')::int, 3))
    returning id into v_id;
  else
    update products set name = trim(p ->> 'name'), slug = v_slug, description = coalesce(p ->> 'description', ''),
      category_id = (p ->> 'categoryId')::uuid, brand_id = v_brand, status = coalesce(p ->> 'status', 'active'),
      is_featured = coalesce((p ->> 'isFeatured')::boolean, false),
      tags = coalesce(array(select jsonb_array_elements_text(p -> 'tags')), '{}'),
      low_stock_threshold = coalesce((p ->> 'lowStockThreshold')::int, 3), updated_at = now()
    where id = v_id;
    if not found then raise exception 'product_not_found'; end if;
  end if;

  for v in select * from jsonb_array_elements(p -> 'variants') loop
    if (v ->> 'price') is null or (v ->> 'price')::numeric < 0 then raise exception 'price_invalid'; end if;
    if nullif(v ->> 'salePrice', '') is not null and (v ->> 'salePrice')::numeric >= (v ->> 'price')::numeric then
      raise exception 'sale_price_invalid';
    end if;
    v_var_id := nullif(v ->> 'id', '')::uuid;
    if v_var_id is null then
      insert into product_variants (product_id, name, price, sale_price, sale_ends_at, sku, barcode, sort_order)
      values (v_id, trim(coalesce(v ->> 'name', '')), (v ->> 'price')::numeric, nullif(v ->> 'salePrice', '')::numeric,
              nullif(v ->> 'saleEndsAt', '')::timestamptz, nullif(trim(v ->> 'sku'), ''), nullif(trim(v ->> 'barcode'), ''), v_order)
      returning id into v_var_id;
      -- الخيار الجديد ممكن يجي معاه أول دفعة مخزون
      v_stock := coalesce(nullif(v ->> 'stock', '')::int, 0);
      if v_stock > 0 then
        insert into stock_batches (variant_id, quantity, initial_qty, expires_at, cost_price)
        values (v_var_id, v_stock, v_stock, nullif(v ->> 'expiresAt', '')::date, nullif(v ->> 'cost', '')::numeric);
      end if;
    else
      update product_variants set name = trim(coalesce(v ->> 'name', '')), price = (v ->> 'price')::numeric,
        sale_price = nullif(v ->> 'salePrice', '')::numeric, sale_ends_at = nullif(v ->> 'saleEndsAt', '')::timestamptz,
        sku = nullif(trim(v ->> 'sku'), ''), barcode = nullif(trim(v ->> 'barcode'), ''), sort_order = v_order
      where id = v_var_id and product_id = v_id;
    end if;
    v_keep := v_keep || v_var_id;
    v_order := v_order + 1;
  end loop;
  -- الخيارات اللي انشالت من الفورم تنحذف (ومخزونها معاها)
  delete from product_variants where product_id = v_id and not (id = any (v_keep));
  return v_id;
end $$;

-- يرجع روابط الصور باش المتصفح يحذفها من التخزين
create or replace function admin_delete_product(p_id uuid) returns text[]
language plpgsql volatile security definer set search_path = public as $$
declare urls text[];
begin
  perform require_admin();
  select coalesce(array_agg(url), '{}') into urls from product_images where product_id = p_id;
  delete from products where id = p_id;
  return urls;
end $$;

create or replace function admin_add_images(p_product_id uuid, p_urls text[]) returns void
language plpgsql volatile security definer set search_path = public as $$
declare start int;
begin
  perform require_admin();
  select coalesce(max(sort_order), -1) + 1 into start from product_images where product_id = p_product_id;
  insert into product_images (product_id, url, sort_order)
  select p_product_id, u, start + ord - 1 from unnest(p_urls) with ordinality as t(u, ord);
end $$;

create or replace function admin_delete_image(p_id uuid) returns text
language plpgsql volatile security definer set search_path = public as $$
declare u text;
begin
  perform require_admin();
  delete from product_images where id = p_id returning url into u;
  return u;
end $$;

create or replace function admin_cover_image(p_id uuid) returns void
language plpgsql volatile security definer set search_path = public as $$
begin
  perform require_admin();
  update product_images set sort_order = (select min(sort_order) - 1 from product_images x where x.product_id = product_images.product_id)
  where id = p_id;
end $$;

-- ─── الدفعات ───
create or replace function admin_add_batch(p_variant_id uuid, p_quantity int, p_expires_at date, p_cost numeric, p_note text)
returns void language plpgsql volatile security definer set search_path = public as $$
begin
  perform require_admin();
  if p_quantity is null or p_quantity < 1 then raise exception 'batch_quantity_required'; end if;
  insert into stock_batches (variant_id, quantity, initial_qty, expires_at, cost_price, note)
  values (p_variant_id, p_quantity, p_quantity, p_expires_at, p_cost, nullif(trim(p_note), ''));
end $$;

create or replace function admin_update_batch(p_id uuid, p_quantity int, p_expires_at date, p_cost numeric)
returns void language plpgsql volatile security definer set search_path = public as $$
begin
  perform require_admin();
  if p_quantity is null or p_quantity < 0 then raise exception 'batch_quantity_invalid'; end if;
  update stock_batches set quantity = p_quantity, expires_at = p_expires_at, cost_price = p_cost where id = p_id;
end $$;

-- الدفعة اللي انباع منها ما نحذفهاش، نصفّرها بس (لو تلغى طلب بعدين، الكمية لازم ترجعلها)
create or replace function admin_delete_batch(p_id uuid) returns void
language plpgsql volatile security definer set search_path = public as $$
begin
  perform require_admin();
  if exists (select 1 from order_allocations where batch_id = p_id) then
    update stock_batches set quantity = 0 where id = p_id;
  else
    delete from stock_batches where id = p_id;
  end if;
end $$;

-- ─── المخزون والصلاحية ───
create or replace function admin_inventory() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform require_admin();
  return jsonb_build_object(
    'value', (select coalesce(sum(quantity * cost_price), 0) from stock_batches
              where quantity > 0 and (expires_at is null or expires_at > current_date)),
    'expiring', (select coalesce(jsonb_agg(jsonb_build_object('id', b.id, 'productId', p.id, 'name', p.name,
                   'variantName', v.name, 'quantity', b.quantity, 'expiresAt', b.expires_at,
                   'daysLeft', b.expires_at - current_date) order by b.expires_at), '[]')
                 from stock_batches b join product_variants v on v.id = b.variant_id join products p on p.id = v.product_id
                 where b.quantity > 0 and b.expires_at <= current_date + 90),
    'low', (select coalesce(jsonb_agg(jsonb_build_object('productId', p.id, 'name', p.name, 'variantName', v.name,
              'qty', s.qty) order by s.qty), '[]')
            from product_variants v join products p on p.id = v.product_id join v_variant_stock s on s.variant_id = v.id
            where p.status = 'active' and s.qty <= p.low_stock_threshold)
  );
end $$;

-- ─── الأقسام ───
create or replace function admin_categories() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform require_admin();
  return (select coalesce(jsonb_agg(to_jsonb(c) || jsonb_build_object(
      'productCount', (select count(*) from products p where p.category_id = c.id),
      'childCount', (select count(*) from categories x where x.parent_id = c.id)) order by c.sort_order, c.name), '[]')
    from categories c);
end $$;

-- p: {id?, name, slug?, parentId?, sortOrder, isActive, image?}
create or replace function admin_save_category(p jsonb) returns void
language plpgsql volatile security definer set search_path = public as $$
declare v_id uuid := nullif(p ->> 'id', '')::uuid; v_parent uuid := nullif(p ->> 'parentId', '')::uuid;
begin
  perform require_admin();
  if length(trim(coalesce(p ->> 'name', ''))) < 2 then raise exception 'category_name_required'; end if;
  if v_parent is not null then
    if v_parent = v_id then raise exception 'category_self_parent'; end if;
    if (select parent_id from categories where id = v_parent) is not null then raise exception 'category_two_levels'; end if;
    if v_id is not null and exists (select 1 from categories where parent_id = v_id) then
      raise exception 'category_has_children';
    end if;
  end if;
  if v_id is null then
    insert into categories (name, slug, parent_id, sort_order, is_active, image)
    values (trim(p ->> 'name'), slugify(coalesce(nullif(p ->> 'slug', ''), p ->> 'name')), v_parent,
            coalesce((p ->> 'sortOrder')::int, 0), coalesce((p ->> 'isActive')::boolean, true), nullif(p ->> 'image', ''));
  else
    update categories set name = trim(p ->> 'name'), slug = slugify(coalesce(nullif(p ->> 'slug', ''), p ->> 'name')),
      parent_id = v_parent, sort_order = coalesce((p ->> 'sortOrder')::int, 0),
      is_active = coalesce((p ->> 'isActive')::boolean, true), image = coalesce(nullif(p ->> 'image', ''), image)
    where id = v_id;
  end if;
exception when unique_violation then raise exception 'category_slug_taken';
end $$;

create or replace function admin_delete_category(p_id uuid) returns text
language plpgsql volatile security definer set search_path = public as $$
declare img text;
begin
  perform require_admin();
  if exists (select 1 from products where category_id = p_id) or exists (select 1 from categories where parent_id = p_id) then
    raise exception 'category_not_empty';
  end if;
  delete from categories where id = p_id returning image into img;
  return img;
end $$;

-- ─── الماركات ───
create or replace function admin_brands() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform require_admin();
  return (select coalesce(jsonb_agg(to_jsonb(b) || jsonb_build_object(
      'productCount', (select count(*) from products p where p.brand_id = b.id)) order by b.name), '[]') from brands b);
end $$;

create or replace function admin_save_brand(p jsonb) returns void
language plpgsql volatile security definer set search_path = public as $$
declare v_id uuid := nullif(p ->> 'id', '')::uuid;
begin
  perform require_admin();
  if length(trim(coalesce(p ->> 'name', ''))) = 0 then raise exception 'brand_name_required'; end if;
  if v_id is null then insert into brands (name, logo) values (trim(p ->> 'name'), nullif(p ->> 'logo', ''));
  else update brands set name = trim(p ->> 'name'), logo = coalesce(nullif(p ->> 'logo', ''), logo) where id = v_id;
  end if;
exception when unique_violation then raise exception 'brand_exists';
end $$;

-- منتجاتها ما تنحذفش، تقعد بدون ماركة
create or replace function admin_delete_brand(p_id uuid) returns text
language plpgsql volatile security definer set search_path = public as $$
declare img text;
begin
  perform require_admin();
  delete from brands where id = p_id returning logo into img;
  return img;
end $$;

-- ─── الإعلانات ───
create or replace function admin_banners() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform require_admin();
  return (select coalesce(jsonb_agg(to_jsonb(b) order by b.sort_order), '[]') from banners b);
end $$;

create or replace function admin_save_banner(p jsonb) returns void
language plpgsql volatile security definer set search_path = public as $$
declare v_id uuid := nullif(p ->> 'id', '')::uuid; v_link text := nullif(trim(p ->> 'link'), '');
begin
  perform require_admin();
  if v_link is not null and v_link !~ '^(/|https?://)' then raise exception 'banner_link_invalid'; end if;
  if v_id is null and nullif(p ->> 'image', '') is null and length(trim(coalesce(p ->> 'title', ''))) = 0 then
    raise exception 'banner_empty';
  end if;
  if v_id is null then
    insert into banners (title, subtitle, image, link, bg_color, sort_order, is_active)
    values (left(coalesce(p ->> 'title', ''), 80), left(coalesce(p ->> 'subtitle', ''), 140), nullif(p ->> 'image', ''),
            v_link, coalesce(nullif(p ->> 'bgColor', ''), '#F6E7A6'), coalesce((p ->> 'sortOrder')::int, 0),
            coalesce((p ->> 'isActive')::boolean, true));
  else
    update banners set title = left(coalesce(p ->> 'title', ''), 80), subtitle = left(coalesce(p ->> 'subtitle', ''), 140),
      image = coalesce(nullif(p ->> 'image', ''), image), link = v_link,
      bg_color = coalesce(nullif(p ->> 'bgColor', ''), bg_color), sort_order = coalesce((p ->> 'sortOrder')::int, 0),
      is_active = coalesce((p ->> 'isActive')::boolean, true)
    where id = v_id;
  end if;
end $$;

create or replace function admin_delete_banner(p_id uuid) returns text
language plpgsql volatile security definer set search_path = public as $$
declare img text;
begin
  perform require_admin();
  delete from banners where id = p_id returning image into img;
  return img;
end $$;

-- ─── المدن والتوصيل ───
create or replace function admin_cities() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform require_admin();
  return (select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'name', r.name,
      'cities', (select coalesce(jsonb_agg(to_jsonb(c) order by c.sort_order, c.name), '[]') from cities c where c.region_id = r.id))
      order by r.sort_order), '[]') from regions r);
end $$;

create or replace function admin_save_city(p jsonb) returns void
language plpgsql volatile security definer set search_path = public as $$
declare v_id uuid := nullif(p ->> 'id', '')::uuid;
begin
  perform require_admin();
  if length(trim(coalesce(p ->> 'name', ''))) = 0 then raise exception 'city_name_required'; end if;
  if nullif(p ->> 'deliveryFee', '') is null then raise exception 'city_fee_required'; end if;
  if v_id is null then
    insert into cities (region_id, name, delivery_fee, delivery_time, is_active, sort_order)
    values ((p ->> 'regionId')::uuid, trim(p ->> 'name'), (p ->> 'deliveryFee')::numeric,
            left(coalesce(p ->> 'deliveryTime', ''), 40), coalesce((p ->> 'isActive')::boolean, true), 999);
  else
    update cities set name = trim(p ->> 'name'), delivery_fee = (p ->> 'deliveryFee')::numeric,
      delivery_time = left(coalesce(p ->> 'deliveryTime', ''), 40), is_active = coalesce((p ->> 'isActive')::boolean, true)
    where id = v_id;
  end if;
exception when unique_violation then raise exception 'city_exists';
end $$;

-- الطلبات القديمة ما تتأثرش، اسم المدينة محفوظ فيها
create or replace function admin_delete_city(p_id uuid) returns void
language plpgsql volatile security definer set search_path = public as $$
begin
  perform require_admin();
  delete from cities where id = p_id;
end $$;

create or replace function admin_add_region(p_name text) returns void
language plpgsql volatile security definer set search_path = public as $$
begin
  perform require_admin();
  if length(trim(coalesce(p_name, ''))) = 0 then raise exception 'region_name_required'; end if;
  insert into regions (name, sort_order) values (trim(p_name), (select coalesce(max(sort_order), 0) + 1 from regions));
exception when unique_violation then raise exception 'region_exists';
end $$;

-- ─── «خبروني لما يتوفر» ───
-- مقسمين حسب الخيار. اللي رجع متوفر يطلع أول، لأنه اللي نكلموا أصحابه توا
create or replace function admin_stock_requests() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform require_admin();
  return (select coalesce(jsonb_agg(jsonb_build_object('variantId', v.id, 'productId', p.id, 'productName', p.name,
      'variantName', v.name, 'slug', p.slug, 'inStock', s.qty > 0,
      'requests', (select jsonb_agg(jsonb_build_object('id', r.id, 'phone', r.phone, 'createdAt', r.created_at) order by r.created_at)
                   from stock_requests r where r.variant_id = v.id and r.notified_at is null))
      order by s.qty > 0 desc, p.name), '[]')
    from product_variants v join products p on p.id = v.product_id join v_variant_stock s on s.variant_id = v.id
    where exists (select 1 from stock_requests r where r.variant_id = v.id and r.notified_at is null));
end $$;

create or replace function admin_mark_notified(p_ids uuid[]) returns void
language plpgsql volatile security definer set search_path = public as $$
begin
  perform require_admin();
  update stock_requests set notified_at = now() where id = any (p_ids) and notified_at is null;
end $$;

-- ─── التقييمات ───
create or replace function admin_reviews(p_pending boolean default true) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform require_admin();
  return (select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'name', r.name, 'rating', r.rating, 'body', r.body,
      'isApproved', r.is_approved, 'createdAt', r.created_at, 'productId', p.id, 'productName', p.name, 'slug', p.slug,
      'orderId', r.order_id, 'orderNumber', (select number from orders o where o.id = r.order_id))
      order by r.created_at desc), '[]')
    from (select * from reviews where is_approved = not p_pending order by created_at desc limit 200) r
    join products p on p.id = r.product_id);
end $$;

create or replace function admin_set_review(p_id uuid, p_approved boolean) returns void
language plpgsql volatile security definer set search_path = public as $$
begin
  perform require_admin();
  update reviews set is_approved = p_approved where id = p_id;
end $$;

create or replace function admin_delete_review(p_id uuid) returns void
language plpgsql volatile security definer set search_path = public as $$
begin
  perform require_admin();
  delete from reviews where id = p_id;
end $$;

-- ─── التقارير ───
create or replace function admin_reports(p_days int default 30) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare d_from timestamptz := ly_today() - make_interval(days => greatest(p_days, 1) - 1);
begin
  perform require_admin();
  return jsonb_build_object(
    'revenue', (select coalesce(sum(subtotal), 0) from orders where created_at >= d_from and status not in ('cancelled', 'returned')),
    'orders', (select count(*) from orders where created_at >= d_from and status not in ('cancelled', 'returned')),
    'cancelled', (select count(*) from orders where created_at >= d_from and status in ('cancelled', 'returned')),
    -- الربح ينحسب بس على الأصناف اللي سجلت سعر شرائها في الدفعة
    'profit', (select coalesce(sum((i.unit_price - i.unit_cost) * i.quantity), 0) from order_items i join orders o on o.id = i.order_id
               where o.created_at >= d_from and o.status not in ('cancelled', 'returned') and i.unit_cost is not null),
    'costCoverage', (select case when count(*) = 0 then 1 else count(i.unit_cost)::numeric / count(*) end
                     from order_items i join orders o on o.id = i.order_id
                     where o.created_at >= d_from and o.status not in ('cancelled', 'returned')),
    'daily', (select jsonb_agg(jsonb_build_object('date', d::date, 'revenue', coalesce(x.revenue, 0), 'orders', coalesce(x.n, 0)) order by d)
              from generate_series((now() at time zone 'Africa/Tripoli')::date - (least(p_days, 30) - 1), (now() at time zone 'Africa/Tripoli')::date, '1 day') d
              left join (select (created_at at time zone 'Africa/Tripoli')::date as day, sum(subtotal) revenue, count(*) n
                         from orders where status not in ('cancelled', 'returned') group by 1) x on x.day = d::date),
    'top', (select coalesce(jsonb_agg(jsonb_build_object('name', name, 'qty', qty) order by qty desc), '[]') from (
              select i.product_name || case when i.variant_name <> '' then ' (' || i.variant_name || ')' else '' end as name,
                     sum(i.quantity) as qty
              from order_items i join orders o on o.id = i.order_id
              where o.created_at >= d_from and o.status not in ('cancelled', 'returned')
              group by 1 order by 2 desc limit 15) t),
    'byCity', (select coalesce(jsonb_agg(jsonb_build_object('name', city_name, 'count', n) order by n desc), '[]') from (
                 select city_name, count(*) n from orders where created_at >= d_from and status not in ('cancelled', 'returned')
                 group by 1 order by 2 desc limit 10) t)
  );
end $$;

-- ─── الإعدادات والحسابات ───
create or replace function admin_save_settings(p jsonb) returns void
language plpgsql volatile security definer set search_path = public as $$
declare k text;
begin
  perform require_admin(true);
  foreach k in array array['whatsapp', 'phone', 'address', 'instagram', 'facebook'] loop
    insert into settings (key, value) values (k, left(coalesce(p ->> k, ''), 300))
    on conflict (key) do update set value = excluded.value;
  end loop;
end $$;

create or replace function admin_list_admins() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform require_admin(true);
  return (select coalesce(jsonb_agg(jsonb_build_object('userId', a.user_id, 'name', a.name, 'role', a.role,
            'email', u.email, 'isMe', a.user_id = auth.uid()) order by a.created_at), '[]')
          from admins a join auth.users u on u.id = a.user_id);
end $$;

-- الحساب لازم يكون معمول قبل في Supabase ← Authentication ← Users
create or replace function admin_add_admin(p_email text, p_name text, p_role text) returns void
language plpgsql volatile security definer set search_path = public as $$
declare uid uuid;
begin
  perform require_admin(true);
  select id into uid from auth.users where lower(email) = lower(trim(p_email));
  if uid is null then raise exception 'admin_user_not_found'; end if;
  insert into admins (user_id, name, role) values (uid, coalesce(nullif(trim(p_name), ''), 'موظف'),
    case when p_role = 'owner' then 'owner' else 'staff' end)
  on conflict (user_id) do update set name = excluded.name, role = excluded.role;
end $$;

create or replace function admin_remove_admin(p_user_id uuid) returns void
language plpgsql volatile security definer set search_path = public as $$
begin
  perform require_admin(true);
  if p_user_id = auth.uid() then raise exception 'cannot_remove_self'; end if;
  delete from admins where user_id = p_user_id;
end $$;

-- نسخة احتياطية: كل البيانات في ملف واحد (الصور ما تدخلش، هي في Storage)
create or replace function admin_backup() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform require_admin(true);
  return jsonb_build_object('version', 1, 'exportedAt', now(),
    'categories', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from categories x),
    'brands', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from brands x),
    'products', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from products x),
    'productImages', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from product_images x),
    'variants', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from product_variants x),
    'batches', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from stock_batches x),
    'regions', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from regions x),
    'cities', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from cities x),
    'orders', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from orders x),
    'orderItems', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from order_items x),
    'allocations', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from order_allocations x),
    'banners', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from banners x),
    'settings', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from settings x),
    'reviews', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from reviews x),
    'stockRequests', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from stock_requests x));
end $$;

-- ════════════════ مين يقدر ينادي شن ════════════════

revoke all on v_variant_stock, v_cards from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;

-- الزبائن (حتى من غير حساب)
grant execute on function
  get_settings(), get_home(), get_categories_tree(), get_category(text, text), get_product(text),
  search_products(text), get_cart(uuid[]), get_delivery(),
  place_order(text, text, uuid, text, text, text, jsonb), get_order(uuid),
  get_offers(), get_cards(uuid[]), get_sitemap(), get_my_orders(uuid[]),
  submit_review(uuid, uuid, int, text), request_stock(uuid, text),
  is_admin(), admin_me()
to anon, authenticated;

-- لوحة التحكم (كل دالة تتأكد بروحها إن اللي داخل أدمن)
grant execute on function
  admin_dashboard(), admin_orders(text, text), admin_order(uuid), admin_update_order(uuid, text, text, text),
  admin_form_options(), admin_products(text, uuid, text), admin_product(uuid), admin_save_product(jsonb),
  admin_delete_product(uuid), admin_add_images(uuid, text[]), admin_delete_image(uuid), admin_cover_image(uuid),
  admin_add_batch(uuid, int, date, numeric, text), admin_update_batch(uuid, int, date, numeric), admin_delete_batch(uuid),
  admin_inventory(), admin_categories(), admin_save_category(jsonb), admin_delete_category(uuid),
  admin_brands(), admin_save_brand(jsonb), admin_delete_brand(uuid),
  admin_banners(), admin_save_banner(jsonb), admin_delete_banner(uuid),
  admin_cities(), admin_save_city(jsonb), admin_delete_city(uuid), admin_add_region(text),
  admin_reports(int), admin_save_settings(jsonb), admin_list_admins(), admin_add_admin(text, text, text),
  admin_remove_admin(uuid), admin_backup(),
  admin_stock_requests(), admin_mark_notified(uuid[]),
  admin_reviews(boolean), admin_set_review(uuid, boolean), admin_delete_review(uuid)
to authenticated;

-- ════════════════ الصور (Supabase Storage) ════════════════
-- bucket اسمه images: أي حد يشوف الصور، والأدمن بس يرفع ويحذف
insert into storage.buckets (id, name, public) values ('images', 'images', true)
on conflict (id) do update set public = true;

drop policy if exists "taj admins upload images" on storage.objects;
create policy "taj admins upload images" on storage.objects for insert to authenticated
  with check (bucket_id = 'images' and public.is_admin());

drop policy if exists "taj admins delete images" on storage.objects;
create policy "taj admins delete images" on storage.objects for delete to authenticated
  using (bucket_id = 'images' and public.is_admin());
