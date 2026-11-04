-- ════════════════════════════════════════════════════════════════
-- تاج — الجداول
-- نشغله في Supabase ← SQL Editor ← New query ← نلصق الملف كله ← Run
-- الترتيب: 01_tables.sql ثم 02_functions.sql ثم 03_seed.sql
-- ════════════════════════════════════════════════════════════════
--
-- قاعدة الحماية اللي ماشي عليها في كل الملفات:
--   الجداول كلها مقفولة (RLS بدون أي policy)، فالمتصفح ما يقدر يقرا ولا يكتب فيها مباشرة.
--   كل حاجة تصير عن طريق دوال (02_functions.sql). الدوال اللي تخص لوحة التحكم
--   تتأكد في أول سطر إن اللي داخل أدمن (is_admin).

create extension if not exists pgcrypto;

-- ─── الأدمن ─────────────────────────────────────
-- الحساب نفسه (الإيميل وكلمة السر) في Supabase Auth.
-- هني نسجل بس مين من الحسابات أدمن، وصلاحيته.
create table if not exists admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  name text not null default 'المدير',
  role text not null default 'owner' check (role in ('owner', 'staff')),
  -- مدير النظام: حسابي أنا، ما يتحذفش وما يتبدلش من اللوحة حتى من مدير ثاني
  is_system boolean not null default false,
  created_at timestamptz not null default now()
);
alter table admins add column if not exists is_system boolean not null default false;

-- الدخول بالاسم، فالاسم لازم ما يتكررش (ة وه نفس الشي، وكبير وصغير نفس الشي)
create or replace function admin_name_key(p text) returns text
language sql immutable as $$ select lower(translate(regexp_replace(btrim(p), '\s+', ' ', 'g'), 'أإآةى', 'اااهي')) $$;
create unique index if not exists admins_name_key on admins (admin_name_key(name));

-- ─── المنتجات والأقسام ──────────────────────────
create table if not exists categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  image text,
  parent_id uuid references categories (id) on delete restrict,
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists categories_parent_idx on categories (parent_id);

create table if not exists brands (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  logo text,
  created_at timestamptz not null default now()
);

create table if not exists products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text not null default '',
  category_id uuid not null references categories (id) on delete restrict,
  brand_id uuid references brands (id) on delete set null,
  status text not null default 'active' check (status in ('active', 'hidden')),
  is_featured boolean not null default false,
  tags text[] not null default '{}',
  low_stock_threshold int not null default 3,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists products_category_idx on products (category_id);

create table if not exists product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products (id) on delete cascade,
  url text not null,
  sort_order int not null default 0
);
create index if not exists product_images_product_idx on product_images (product_id);

-- الخيار = الحجم أو درجة اللون، بسعره. كل منتج عنده خيار واحد على الأقل
-- (المنتج اللي ما عندهش أحجام عنده خيار واحد اسمه فاضي).
create table if not exists product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products (id) on delete cascade,
  name text not null default '',
  sku text unique,
  barcode text,
  price numeric(10, 2) not null check (price >= 0),
  sale_price numeric(10, 2) check (sale_price >= 0),
  sale_ends_at timestamptz,
  sort_order int not null default 0
);
create index if not exists product_variants_product_idx on product_variants (product_id);

-- الدفعة = شحنة وصلت للمحل، بكميتها وصلاحيتها وسعر شرائها.
-- المخزون = مجموع الدفعات اللي فيها بضاعة وصلاحيتها ما خلصتش.
create table if not exists stock_batches (
  id uuid primary key default gen_random_uuid(),
  variant_id uuid not null references product_variants (id) on delete cascade,
  quantity int not null check (quantity >= 0),
  initial_qty int not null,
  expires_at date,
  cost_price numeric(10, 2),
  received_at timestamptz not null default now(),
  note text
);
create index if not exists stock_batches_variant_idx on stock_batches (variant_id);

-- ─── التوصيل ────────────────────────────────────
create table if not exists regions (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  sort_order int not null default 0
);

create table if not exists cities (
  id uuid primary key default gen_random_uuid(),
  region_id uuid not null references regions (id) on delete restrict,
  name text not null,
  delivery_fee numeric(10, 2) not null,
  delivery_time text not null default '',
  sort_order int not null default 0,
  is_active boolean not null default true,
  unique (region_id, name)
);

-- ─── الطلبات ────────────────────────────────────
create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  number serial unique,
  -- يطلع في رابط صفحة الطلب للزبون. عشوائي باش ما حد يقدر يخمّن طلبات غيره
  public_token uuid not null unique default gen_random_uuid(),
  customer_name text not null,
  phone text not null,
  city_id uuid references cities (id) on delete set null,
  city_name text not null,
  address text not null,
  notes text not null default '',
  subtotal numeric(10, 2) not null,
  delivery_fee numeric(10, 2) not null,
  discount numeric(10, 2) not null default 0,
  total numeric(10, 2) not null,
  payment_method text not null default 'cod' check (payment_method in ('cod', 'sadad', 'edfali', 'local_card')),
  payment_status text not null default 'pending' check (payment_status in ('pending', 'paid', 'failed', 'refunded')),
  status text not null default 'new' check (status in ('awaiting_payment', 'new', 'confirmed', 'preparing', 'shipped', 'delivered', 'cancelled', 'returned')),
  admin_note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists orders_status_idx on orders (status);
create index if not exists orders_created_idx on orders (created_at);

create table if not exists order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders (id) on delete cascade,
  variant_id uuid references product_variants (id) on delete set null,
  product_name text not null,
  variant_name text not null default '',
  unit_price numeric(10, 2) not null,
  -- متوسط سعر الشراء وقت البيع، نحسب بيه الربح في التقارير
  unit_cost numeric(10, 2),
  quantity int not null check (quantity > 0)
);
create index if not exists order_items_order_idx on order_items (order_id);

-- كل صنف من أي دفعة انخصم، باش لو تلغى الطلب نرجعه لنفس الدفعة
create table if not exists order_allocations (
  id uuid primary key default gen_random_uuid(),
  order_item_id uuid not null references order_items (id) on delete cascade,
  batch_id uuid not null references stock_batches (id) on delete cascade,
  quantity int not null
);
create index if not exists order_allocations_item_idx on order_allocations (order_item_id);

-- ─── الإعلانات والإعدادات ───────────────────────
create table if not exists banners (
  id uuid primary key default gen_random_uuid(),
  title text not null default '',
  subtitle text not null default '',
  image text,
  link text,
  bg_color text not null default '#F4ECE4',
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- بيانات المحل اللي تظهر للزبون: whatsapp, phone, address, instagram, facebook
create table if not exists settings (
  key text primary key,
  value text not null default ''
);

-- ─── الزبائن: تقييمات و«خبروني لما يتوفر» ───────
-- التقييم يجي من صفحة الطلب بعد ما يتسلم، فكل تقييم مربوط بطلب حقيقي.
-- ما يبانش في المتجر لين نوافق عليه من لوحة التحكم.
create table if not exists reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products (id) on delete cascade,
  order_id uuid references orders (id) on delete set null,
  name text not null,
  rating int not null check (rating between 1 and 5),
  body text not null default '',
  is_approved boolean not null default false,
  created_at timestamptz not null default now(),
  unique (order_id, product_id)
);
create index if not exists reviews_product_idx on reviews (product_id) where is_approved;

-- زبون حط رقمه على منتج خالص. لما نزيدوا دفعة، نلقوه في لوحة التحكم ونكلموه بواتساب
create table if not exists stock_requests (
  id uuid primary key default gen_random_uuid(),
  variant_id uuid not null references product_variants (id) on delete cascade,
  phone text not null,
  created_at timestamptz not null default now(),
  notified_at timestamptz
);
-- نفس الرقم على نفس الخيار مرة وحدة بس (لين نبلغوه)
create unique index if not exists stock_requests_waiting_idx on stock_requests (variant_id, phone) where notified_at is null;

-- ─── المخزون: «متوفر» ولا «خالص» ────────────────
-- خالي ما يحسبش الكميات ولا الصلاحية. كل خيار يحدده من فورم المنتج: متوفر ولا خالص.
-- جداول الدفعات (stock_batches) والماركات والتقييمات و«خبروني» تقعد ببياناتها، بس الموقع ما عادش يستعملها.
alter table product_variants add column if not exists is_available boolean not null default true;

-- ─── تبديل الهوية (تاج الذهبية) ────────────────
-- لون خلفية الإعلان الجديد ولّا كريمي بدل الأصفر. الإعلانات القديمة تقعد بلونها، نبدلوه من لوحة التحكم
alter table banners alter column bg_color set default '#F4ECE4';

-- ─── إشعارات الطلبات الجديدة (Web Push) ─────────
-- مفاتيح الإشعارات (VAPID): يتولدوا في متصفح الأدمن أول مرة يفعّل الإشعارات، ويتحفظوا هني.
-- السري ما يطلعش من قاعدة البيانات إلا للدالة notify-new-order (اللي تبعت الإشعار).
create table if not exists push_keys (
  id int primary key default 1 check (id = 1),
  public_key text not null,
  private_key text not null,
  -- عنوان الدالة notify-new-order. يتحفظ من المتصفح باش ما نكتبوش عنوان المشروع في الملف هذا
  notify_url text not null default '',
  -- لما الأدمن يدوس «جرّب»: الدالة تقبل التجربة دقيقة وحدة بس بعدها
  test_requested_at timestamptz,
  created_at timestamptz not null default now()
);

-- كل موبايل فعّل الإشعارات: العنوان اللي نبعتوله عليه
create table if not exists push_subscriptions (
  endpoint text primary key,
  p256dh text not null,
  auth text not null,
  user_id uuid references auth.users (id) on delete cascade,
  label text not null default '',
  created_at timestamptz not null default now()
);

-- باش كل طلب يتبعت عليه إشعار مرة وحدة بس
alter table orders add column if not exists push_sent_at timestamptz;

-- pg_net: قاعدة البيانات تنادي الدالة notify-new-order أول ما يتسجل طلب.
-- لو مش موجودة (مثلاً قاعدة تجربة على الجهاز) نكملوا عادي، الطلبات تخدم بس من غير إشعار.
do $$
begin
  create extension if not exists pg_net;
exception when others then
  raise notice 'pg_net مش متوفرة، الإشعارات ما تخدمش: %', sqlerrm;
end $$;

-- ─── الدفع الإلكتروني (Plutu: سداد، ادفعلي، البطاقات المحلية) ─────
-- الطلب اللي ينتظر الدفع حالته awaiting_payment، وما يولّيش «جديد» (ولا يجي عليه إشعار) لين يندفع.
alter table orders drop constraint if exists orders_status_check;
alter table orders add constraint orders_status_check
  check (status in ('awaiting_payment', 'new', 'confirmed', 'preparing', 'shipped', 'delivered', 'cancelled', 'returned'));
-- رقم العملية عند Plutu (نرجعوله لو صار مشكل في الدفع)
alter table orders add column if not exists payment_ref text not null default '';
-- رقم الفاتورة اللي بعتناه لـ Plutu. يتبدل كل محاولة، لأن Plutu ما يقبلش نفس الرقم مرتين
alter table orders add column if not exists payment_invoice text;
create unique index if not exists orders_payment_invoice_idx on orders (payment_invoice) where payment_invoice is not null;
-- سداد وادفعلي: الرقم اللي يرجعه Plutu بعد ما يبعت الكود، ونحتاجوه في التأكيد
alter table orders add column if not exists payment_process_id text;
-- كم مرة حاول يدفع. نوقفوه بعد شوية باش محد يستعمل الموقع يبعت أكواد لأرقام الناس
alter table orders add column if not exists payment_attempts int not null default 0;

-- ─── القفل ──────────────────────────────────────
-- RLS شغّال على كل جدول وما فيش ولا policy = المتصفح ما يوصل لحتى جدول.
do $$
declare t text;
begin
  foreach t in array array['admins','categories','brands','products','product_images','product_variants',
    'stock_batches','regions','cities','orders','order_items','order_allocations','banners','settings',
    'reviews','stock_requests','push_keys','push_subscriptions']
  loop
    execute format('alter table %I enable row level security', t);
    execute format('revoke all on table %I from anon, authenticated', t);
  end loop;
end $$;
