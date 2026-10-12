# تاج: متجر العطور ومستحضرات التجميل

موقع محل تاج متاع خالي: متجر للزبائن، ولوحة تحكم نديروا منها كل شي.
مبني بنفس طريقة كرستال، والكل مجاني:

| الخدمة | شن تعمل |
|---|---|
| GitHub | يحفظ الكود |
| Cloudflare | يعرض الموقع (صفحات جاهزة، ما فيش سيرفر) |
| Supabase | قاعدة البيانات، الدخول للوحة التحكم، والصور |

الصفحات تكلم Supabase مباشرة من المتصفح. الجداول كلها مقفولة، وكل حاجة تصير
عن طريق دوال PL/pgSQL في `supabase/02_functions.sql`. دوال لوحة التحكم تتأكد إن اللي داخل أدمن.

## أول مرة: تجهيز Supabase

1. Supabase ← **SQL Editor** ← New query. نلصق كل ملف ونضغط Run، بالترتيب:
   1. `supabase/01_tables.sql`: الجداول
   2. `supabase/02_functions.sql`: الدوال، والحماية، ومكان الصور
   3. `supabase/03_seed.sql`: الأقسام، والمدن وأسعار التوصيل
2. **Authentication** ← **Users** ← **Add user**: نعمل حساب الأدمن (إيميل وكلمة سر).
3. نرجع لـ **SQL Editor** ونشغل السطر هذا (بالإيميل اللي عملناه):
   ```sql
   insert into admins (user_id, name, role) select id, 'المدير', 'owner' from auth.users where email = 'الإيميل هني';
   ```

## Cloudflare

**Workers & Pages** ← Create ← Import a repository ← نختار `Hybh23/Taj`:

| الخانة | القيمة |
|---|---|
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy` |

وفي **Advanced settings** ← **Build variables** نزيد:

| الاسم | القيمة |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | رابط المشروع من Supabase ← Project Settings ← API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | المفتاح العام (anon / publishable) من نفس الصفحة |

- Cloudflare يقرا `wrangler.jsonc` ويعرض مجلد `out` كما هو. ما فيش سيرفر، والصفحات الثابتة مجانية.
- المفتاح هذا عام عادي ويطلع في المتصفح. ما نحطوش أبداً الـ service_role أو الـ secret key.
- كل ما ندمجوا في `main`، Cloudflare يبني وينشر لوحده.

## على جهازي

```bash
cp .env.example .env.local   # نعبي رابط Supabase والمفتاح العام
npm install
npm run dev                  # http://localhost:3000 والإدارة في /admin
```

## وين نلقى كل حاجة

| المجلد | شن فيه |
|---|---|
| `supabase/` | قاعدة البيانات: الجداول، الدوال (كل المنطق)، والبيانات الأولية |
| `src/app/(store)/` | صفحات المتجر |
| `src/app/admin/` | صفحات لوحة التحكم |
| `src/components/store/views/` | محتوى كل صفحة في المتجر |
| `src/components/admin/views/` | محتوى كل صفحة في لوحة التحكم |
| `src/components/cart/` | السلة وإتمام الطلب |
| `src/lib/supabase.ts` | الاتصال بـ Supabase، و `rpc()` اللي تنادي الدوال |

## حاجات لازم ما ننساهاش

- **المخزون بالدفعة:** كل شحنة تجي نسجلها دفعة بكميتها وصلاحيتها وسعر شرائها.
  - البيع يخصم من الأقرب صلاحية، والمنتهي ما ينباعش.
  - لو طلب تلغى، الكمية ترجع لنفس الدفعة.
  - كل هذا في دالة `place_order`.
- **الأسعار:** تنحسب في قاعدة البيانات، مش في المتصفح.
- **أي جدول جديد:** لازم RLS شغّال عليه، وما يتقراش إلا عن طريق دالة.
- **الدفع:** الدفع عند الاستلام شغّال. سداد وادفعلي والبطاقات المحلية يحتاجوا Supabase Edge Function تخبي مفاتيح Plutu (`src/lib/payment-methods.ts`).
- **الصفحات:** المنتج والقسم والطلب يتحددوا من الرابط: `/product/?slug=...` و `/category/?slug=...` و `/order/?token=...`.
