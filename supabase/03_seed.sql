-- ════════════════════════════════════════════════════════════════
-- تاج — البيانات الأولية: الأقسام، المدن وأسعار التوصيل
-- نشغله بعد 02_functions.sql. لو تشغل مرة ثانية ما يكرر شي.
-- ════════════════════════════════════════════════════════════════

-- ─── الأقسام ───
-- الـ slug هو اللي يطلع في الرابط، فما نبدلهوش بعد ما الموقع يطلع
insert into categories (name, slug, sort_order) values ('عطور', 'perfumes', 0) on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'عطور نسائية', 'women-perfumes', 0, id from categories where slug = 'perfumes' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'عطور رجالية', 'men-perfumes', 1, id from categories where slug = 'perfumes' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'عطور للجنسين', 'unisex-perfumes', 2, id from categories where slug = 'perfumes' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'عطور أطفال', 'kids-perfumes', 3, id from categories where slug = 'perfumes' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'بخاخات الجسم والشعر', 'body-hair-mists', 4, id from categories where slug = 'perfumes' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'بخور ومعطرات', 'incense', 5, id from categories where slug = 'perfumes' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'مجموعات عطور', 'perfume-sets', 6, id from categories where slug = 'perfumes' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order) values ('مكياج', 'makeup', 1) on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'بودرة', 'powder', 0, id from categories where slug = 'makeup' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'كريم أساس', 'foundation', 1, id from categories where slug = 'makeup' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'كونسيلر', 'concealer', 2, id from categories where slug = 'makeup' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'برايمر ومثبت', 'primer-setting', 3, id from categories where slug = 'makeup' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'أحمر خدود', 'blush', 4, id from categories where slug = 'makeup' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'برونزر وهايلايتر', 'bronzer-highlighter', 5, id from categories where slug = 'makeup' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'مكياج عيون', 'eye-makeup', 6, id from categories where slug = 'makeup' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'ماسكرا', 'mascara', 7, id from categories where slug = 'makeup' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'آيلاينر وكحل', 'eyeliner', 8, id from categories where slug = 'makeup' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'رموش صناعية', 'lashes', 9, id from categories where slug = 'makeup' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'مكياج شفايف', 'lips', 10, id from categories where slug = 'makeup' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'مزيل مكياج', 'makeup-remover', 11, id from categories where slug = 'makeup' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order) values ('الحواجب', 'brows', 2) on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'أقلام حواجب', 'brow-pencils', 0, id from categories where slug = 'brows' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'جل وصبغة حواجب', 'brow-gel', 1, id from categories where slug = 'brows' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'أدوات الحواجب', 'brow-tools', 2, id from categories where slug = 'brows' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order) values ('العناية بالشعر', 'hair-care', 3) on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'شامبو', 'shampoo', 0, id from categories where slug = 'hair-care' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'بلسم', 'conditioner', 1, id from categories where slug = 'hair-care' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'صبغة', 'hair-color', 2, id from categories where slug = 'hair-care' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'زيوت', 'hair-oils', 3, id from categories where slug = 'hair-care' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'سيرومات', 'hair-serums', 4, id from categories where slug = 'hair-care' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'ماسكات', 'hair-masks', 5, id from categories where slug = 'hair-care' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'حماية من الحرارة', 'heat-protection', 6, id from categories where slug = 'hair-care' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'تصفيف', 'hair-styling', 7, id from categories where slug = 'hair-care' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order) values ('العناية بالوجه', 'face-care', 4) on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'غسول', 'cleanser', 0, id from categories where slug = 'face-care' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'مرطب', 'face-moisturizer', 1, id from categories where slug = 'face-care' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'تونر', 'toner', 2, id from categories where slug = 'face-care' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'سيروم', 'face-serum', 3, id from categories where slug = 'face-care' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'سيكا', 'cica', 4, id from categories where slug = 'face-care' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'مقشر', 'face-scrub', 5, id from categories where slug = 'face-care' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'واقي شمس', 'sunscreen', 6, id from categories where slug = 'face-care' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'ماسكات وجه', 'face-masks', 7, id from categories where slug = 'face-care' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'محيط العين', 'eye-care', 8, id from categories where slug = 'face-care' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order) values ('العناية بالجسم', 'body-care', 5) on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'مرطب', 'body-moisturizer', 0, id from categories where slug = 'body-care' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'ماسك', 'body-mask', 1, id from categories where slug = 'body-care' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'مقشر', 'body-scrub', 2, id from categories where slug = 'body-care' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'زيوت جسم', 'body-oils', 3, id from categories where slug = 'body-care' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'مزيل عرق', 'deodorant', 4, id from categories where slug = 'body-care' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'شاور جل وصابون', 'shower', 5, id from categories where slug = 'body-care' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'إزالة الشعر', 'hair-removal', 6, id from categories where slug = 'body-care' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order) values ('الأجهزة', 'devices', 6) on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'أجهزة الشعر', 'hair-devices', 0, id from categories where slug = 'devices' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'أجهزة الجسم', 'body-devices', 1, id from categories where slug = 'devices' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'أجهزة الوجه', 'face-devices', 2, id from categories where slug = 'devices' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order) values ('العدسات', 'lenses', 7) on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'عدسات ملونة', 'color-lenses', 0, id from categories where slug = 'lenses' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'محاليل وعلب', 'lens-care', 1, id from categories where slug = 'lenses' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order) values ('الأظافر', 'nails', 8) on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'طلاء أظافر', 'nail-polish', 0, id from categories where slug = 'nails' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'مزيل طلاء', 'polish-remover', 1, id from categories where slug = 'nails' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'أظافر صناعية', 'press-on-nails', 2, id from categories where slug = 'nails' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'عناية وأدوات', 'nail-tools', 3, id from categories where slug = 'nails' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order) values ('فرش', 'brushes', 9) on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'فرش مكياج', 'makeup-brushes', 0, id from categories where slug = 'brushes' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'إسفنج وبيوتي بلندر', 'sponges', 1, id from categories where slug = 'brushes' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'فرش شعر', 'hair-brushes', 2, id from categories where slug = 'brushes' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order) values ('حقائب', 'bags', 10) on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'حقائب مكياج', 'makeup-bags', 0, id from categories where slug = 'bags' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'منظمات', 'organizers', 1, id from categories where slug = 'bags' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order) values ('إكسسوارات', 'accessories', 11) on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'مرايات', 'mirrors', 0, id from categories where slug = 'accessories' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'إكسسوارات شعر', 'hair-accessories', 1, id from categories where slug = 'accessories' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order) values ('رجالي', 'men', 12) on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'العناية باللحية', 'beard-care', 0, id from categories where slug = 'men' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order, parent_id) select 'حلاقة', 'shaving', 1, id from categories where slug = 'men' on conflict (slug) do nothing;
insert into categories (name, slug, sort_order) values ('هدايا ومجموعات', 'gifts', 13) on conflict (slug) do nothing;

-- ─── المدن وأسعار التوصيل من طرابلس (من جدول شركة التوصيل) ───
-- بعدها نعدلها من «المدن والتوصيل» في لوحة التحكم
insert into regions (name, sort_order) values ('المنطقة الغربية', 0) on conflict (name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'طرابلس', 10, 'خلال 24 ساعة', 0 from regions where name = 'المنطقة الغربية' on conflict (region_id, name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'ضواحي طرابلس', 15, 'خلال 24 ساعة', 1 from regions where name = 'المنطقة الغربية' on conflict (region_id, name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'مصراتة', 20, '1-2 أيام', 2 from regions where name = 'المنطقة الغربية' on conflict (region_id, name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'الخمس', 20, '1-2 أيام', 3 from regions where name = 'المنطقة الغربية' on conflict (region_id, name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'الزاوية', 20, '1-2 أيام', 4 from regions where name = 'المنطقة الغربية' on conflict (region_id, name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'ورشفانة', 25, '1-2 أيام', 5 from regions where name = 'المنطقة الغربية' on conflict (region_id, name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'صرمان', 20, '1-2 أيام', 6 from regions where name = 'المنطقة الغربية' on conflict (region_id, name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'صبراتة', 20, '1-2 أيام', 7 from regions where name = 'المنطقة الغربية' on conflict (region_id, name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'العجيلات', 30, '1-2 أيام', 8 from regions where name = 'المنطقة الغربية' on conflict (region_id, name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'زوارة', 30, '1-2 أيام', 9 from regions where name = 'المنطقة الغربية' on conflict (region_id, name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'زلطن', 35, '1-2 أيام', 10 from regions where name = 'المنطقة الغربية' on conflict (region_id, name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'رقدالين', 35, '1-2 أيام', 11 from regions where name = 'المنطقة الغربية' on conflict (region_id, name) do nothing;
insert into regions (name, sort_order) values ('الجبل الغربي', 1) on conflict (name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'غريان', 25, '2-3 أيام', 0 from regions where name = 'الجبل الغربي' on conflict (region_id, name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'يفرن', 35, '2-3 أيام', 1 from regions where name = 'الجبل الغربي' on conflict (region_id, name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'ككلة', 35, '2-3 أيام', 2 from regions where name = 'الجبل الغربي' on conflict (region_id, name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'الزنتان', 35, '2-3 أيام', 3 from regions where name = 'الجبل الغربي' on conflict (region_id, name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'جادو', 35, '2-3 أيام', 4 from regions where name = 'الجبل الغربي' on conflict (region_id, name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'الرحيبات', 35, '2-3 أيام', 5 from regions where name = 'الجبل الغربي' on conflict (region_id, name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'الجوش', 35, '2-3 أيام', 6 from regions where name = 'الجبل الغربي' on conflict (region_id, name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'الحرابة', 35, '2-3 أيام', 7 from regions where name = 'الجبل الغربي' on conflict (region_id, name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'الرابطة', 35, '2-3 أيام', 8 from regions where name = 'الجبل الغربي' on conflict (region_id, name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'كاباو', 35, '2-3 أيام', 9 from regions where name = 'الجبل الغربي' on conflict (region_id, name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'الأصابعة', 35, '2-3 أيام', 10 from regions where name = 'الجبل الغربي' on conflict (region_id, name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'القلعة', 35, '2-3 أيام', 11 from regions where name = 'الجبل الغربي' on conflict (region_id, name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'القواليش', 35, '2-3 أيام', 12 from regions where name = 'الجبل الغربي' on conflict (region_id, name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'الرياينة', 35, '2-3 أيام', 13 from regions where name = 'الجبل الغربي' on conflict (region_id, name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'قصر الحاج', 35, '2-3 أيام', 14 from regions where name = 'الجبل الغربي' on conflict (region_id, name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'الرجبان', 35, '2-3 أيام', 15 from regions where name = 'الجبل الغربي' on conflict (region_id, name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'تيجي', 35, '2-3 أيام', 16 from regions where name = 'الجبل الغربي' on conflict (region_id, name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'بدر', 35, '2-3 أيام', 17 from regions where name = 'الجبل الغربي' on conflict (region_id, name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'وازن', 40, '2-3 أيام', 18 from regions where name = 'الجبل الغربي' on conflict (region_id, name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'نالوت', 40, '2-3 أيام', 19 from regions where name = 'الجبل الغربي' on conflict (region_id, name) do nothing;
insert into regions (name, sort_order) values ('المنطقة الوسطى', 2) on conflict (name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'ترهونة', 20, '2-3 أيام', 0 from regions where name = 'المنطقة الوسطى' on conflict (region_id, name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'بني وليد', 25, '2-3 أيام', 1 from regions where name = 'المنطقة الوسطى' on conflict (region_id, name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'مسلاتة', 25, '2-3 أيام', 2 from regions where name = 'المنطقة الوسطى' on conflict (region_id, name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'سرت', 30, '2-3 أيام', 3 from regions where name = 'المنطقة الوسطى' on conflict (region_id, name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'تاورغاء', 30, '2-3 أيام', 4 from regions where name = 'المنطقة الوسطى' on conflict (region_id, name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'البريقة', 30, '2-3 أيام', 5 from regions where name = 'المنطقة الوسطى' on conflict (region_id, name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'بن جواد', 30, '2-3 أيام', 6 from regions where name = 'المنطقة الوسطى' on conflict (region_id, name) do nothing;
insert into regions (name, sort_order) values ('المنطقة الشرقية', 3) on conflict (name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'بنغازي', 20, '2-3 أيام', 0 from regions where name = 'المنطقة الشرقية' on conflict (region_id, name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'ضواحي بنغازي', 25, '2-3 أيام', 1 from regions where name = 'المنطقة الشرقية' on conflict (region_id, name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'اجدابيا', 30, '2-3 أيام', 2 from regions where name = 'المنطقة الشرقية' on conflict (region_id, name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'المرج', 30, '2-4 أيام', 3 from regions where name = 'المنطقة الشرقية' on conflict (region_id, name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'البيضاء', 30, '2-4 أيام', 4 from regions where name = 'المنطقة الشرقية' on conflict (region_id, name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'قمينس', 30, '2-4 أيام', 5 from regions where name = 'المنطقة الشرقية' on conflict (region_id, name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'توكرة', 30, '2-4 أيام', 6 from regions where name = 'المنطقة الشرقية' on conflict (region_id, name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'شحات', 30, '2-4 أيام', 7 from regions where name = 'المنطقة الشرقية' on conflict (region_id, name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'سوسة', 30, '2-4 أيام', 8 from regions where name = 'المنطقة الشرقية' on conflict (region_id, name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'درنة', 40, '2-4 أيام', 9 from regions where name = 'المنطقة الشرقية' on conflict (region_id, name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'طبرق', 35, '2-5 أيام', 10 from regions where name = 'المنطقة الشرقية' on conflict (region_id, name) do nothing;
insert into regions (name, sort_order) values ('المنطقة الجنوبية', 4) on conflict (name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'الجفرة', 30, '2-3 أيام', 0 from regions where name = 'المنطقة الجنوبية' on conflict (region_id, name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'هون', 30, '2-3 أيام', 1 from regions where name = 'المنطقة الجنوبية' on conflict (region_id, name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'سوكنة', 30, '2-3 أيام', 2 from regions where name = 'المنطقة الجنوبية' on conflict (region_id, name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'زلة', 40, '2-3 أيام', 3 from regions where name = 'المنطقة الجنوبية' on conflict (region_id, name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'براك الشاطئ', 35, '2-3 أيام', 4 from regions where name = 'المنطقة الجنوبية' on conflict (region_id, name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'سبها', 30, '2-3 أيام', 5 from regions where name = 'المنطقة الجنوبية' on conflict (region_id, name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'أوباري', 45, '2-5 أيام', 6 from regions where name = 'المنطقة الجنوبية' on conflict (region_id, name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'الكفرة', 45, '2-5 أيام', 7 from regions where name = 'المنطقة الجنوبية' on conflict (region_id, name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'أم الأرانب', 45, '2-5 أيام', 8 from regions where name = 'المنطقة الجنوبية' on conflict (region_id, name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'تراغن', 45, '2-5 أيام', 9 from regions where name = 'المنطقة الجنوبية' on conflict (region_id, name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'مرزق', 45, '2-5 أيام', 10 from regions where name = 'المنطقة الجنوبية' on conflict (region_id, name) do nothing;
insert into cities (region_id, name, delivery_fee, delivery_time, sort_order) select id, 'غات', 50, '2-5 أيام', 11 from regions where name = 'المنطقة الجنوبية' on conflict (region_id, name) do nothing;

-- ─── بيانات المحل (تتعدل من «الإعدادات») ───
insert into settings (key, value) values ('whatsapp', ''), ('phone', ''), ('address', ''), ('instagram', ''), ('facebook', '')
on conflict (key) do nothing;

-- ─── أول أدمن ───
-- 1. Supabase ← Authentication ← Users ← Add user: نكتب الإيميل وكلمة السر
-- 2. نبدل الإيميل تحت بنفس الإيميل ونشغل السطر هذا بروحه:
-- insert into admins (user_id, name, role) select id, 'المدير', 'owner' from auth.users where email = 'admin@example.com';

