-- ════════════════ مزامنة الكتالوج الفورية (اختيار هيبه 2027-01-02) ════════════════
-- الفكرة: أي حفظ/إضافة/تعديل/مسح في لوحة الإدارة يعلّم «فيه تغيير يستنى»،
-- وبعد ما تهدى التعديلات 45 ثانية، قاعدة البيانات بروحها تنادي GitHub
-- باش يشغّل workflow مزامنة الكتالوج وينشر للزبائن على Cloudflare.
-- المفتاح السري يقعد في Supabase Vault بس: ما يطلعش للمتصفح ولا للريبو ولا للشات.
--
-- ⚠️ ما يتشغلش الملف هذا حي إلا بعد دمج PR الكتالوج وموافقة هيبه على الربط،
-- وبعد ما يتحط سر GitHub في Vault (الخطوات في README).

-- حالة المزامنة: سطر واحد بس
create table if not exists catalog_sync_state (
  id int primary key default 1 check (id = 1),
  pending boolean not null default false,
  last_change_at timestamptz,
  last_dispatch_at timestamptz
);
insert into catalog_sync_state (id) values (1) on conflict (id) do nothing;
alter table catalog_sync_state enable row level security;
-- ما فيش policies: الجدول مقفول على الكل، الدوال security definer بس توصلّه

-- داخلية: أي تعديل في جداول العرض يعلّم إن الكتالوج تبدل.
-- ما تناديش GitHub طول هني، باش عشر تعديلات ورا بعض يولّوا مزامنة وحدة.
create or replace function catalog_sync_mark() returns trigger
language plpgsql volatile security definer set search_path = public as $$
begin
  update catalog_sync_state
     set pending = true, last_change_at = now()
   where id = 1;
  return null;
exception when others then
  -- المزامنة ما توقفش حفظ خالي أبداً؛ الفحص الاحتياطي يلقطها بعدين
  return null;
end $$;

-- الجداول اللي يقراها get_catalog() للعرض: منتجات وصورها وخياراتها، أقسام،
-- بانر، إعدادات العرض والدفع، ومدن ومناطق التوصيل.
-- الطلبات والحسابات والإشعارات برا، باش ما تصيرش حلقة مزامنة على كل طلب.
do $$
declare t text;
begin
  foreach t in array array[
    'products', 'product_images', 'product_variants',
    'categories', 'banners', 'settings', 'cities', 'regions'
  ] loop
    execute format('drop trigger if exists catalog_sync_mark on %I', t);
    execute format(
      'create trigger catalog_sync_mark after insert or update or delete on %I
       for each statement execute function catalog_sync_mark()', t);
  end loop;
end $$;

-- داخلية: تنادي GitHub لو فيه تغيير وهديت التعديلات 45 ثانية.
-- pg_net يبعت بعد ما المعاملة تتحفظ، فلو فشل النداء الحفظ ما يتأثرش،
-- والمجدولة الاحتياطية في GitHub (كل ساعة) تلقط أي إشارة ضاعت.
create or replace function catalog_sync_dispatch() returns boolean
language plpgsql volatile security definer set search_path = public as $$
declare
  v_state catalog_sync_state%rowtype;
  v_token text;
begin
  select * into v_state from catalog_sync_state where id = 1 for update;
  if not v_state.pending then return false; end if;
  if v_state.last_change_at > now() - interval '45 seconds' then return false; end if;

  select decrypted_secret into v_token
    from vault.decrypted_secrets
   where name = 'github_catalog_sync_token';
  if coalesce(v_token, '') = '' then
    -- السر ما تحطش بعد: نخلوا pending زي ما هي، والمجدولة الاحتياطية تخدم
    return false;
  end if;

  perform net.http_post(
    url := 'https://api.github.com/repos/Hybh23/Taj/actions/workflows/catalog-sync.yml/dispatches',
    body := '{"ref":"main"}'::jsonb,
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Accept', 'application/vnd.github+json',
      'X-GitHub-Api-Version', '2022-11-28',
      'User-Agent', 'taj-catalog-sync',
      'Authorization', 'Bearer ' || v_token
    ),
    timeout_milliseconds := 10000
  );
  update catalog_sync_state
     set pending = false, last_dispatch_at = now()
   where id = 1;
  return true;
exception when others then
  return false;
end $$;

-- للأدمن بس: يشوف حالة المزامنة من غير ما يشوف أي سر
create or replace function admin_catalog_sync_status() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform require_admin();
  return (select jsonb_build_object(
    'pending', pending,
    'lastChangeAt', last_change_at,
    'lastDispatchAt', last_dispatch_at,
    'tokenReady', exists (
      select 1 from vault.decrypted_secrets
       where name = 'github_catalog_sync_token')
  ) from catalog_sync_state where id = 1);
end $$;

revoke execute on function catalog_sync_mark() from public, anon, authenticated;
revoke execute on function catalog_sync_dispatch() from public, anon, authenticated;
revoke execute on function admin_catalog_sync_status() from public, anon;
grant execute on function admin_catalog_sync_status() to authenticated;

-- كل دقيقة نفحصوا: فيه تغيير هدى؟ نادوا GitHub.
-- لو pg_cron مش متوفرة، المجدولة الاحتياطية في GitHub تقعد تخدم بروحها.
do $$
begin
  create extension if not exists pg_cron;
  perform cron.unschedule('taj-catalog-sync')
    where exists (select 1 from cron.job where jobname = 'taj-catalog-sync');
  perform cron.schedule('taj-catalog-sync', '* * * * *',
                        'select catalog_sync_dispatch()');
exception when others then
  raise notice 'pg_cron مش متوفرة، المزامنة الفورية ما تخدمش والمجدولة الاحتياطية بس: %', sqlerrm;
end $$;
