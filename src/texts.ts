// ════════════════════════════════════════════════════════════════
//  كل نصوص الموقع هني
// ════════════════════════════════════════════════════════════════
//
//  باش نبدل أي كلام في الموقع، نبدله هني بس، وما نمسش أي ملف ثاني.
//
//  قواعد بسيطة:
//  - نبدل الكلام اللي بين علامتي التنصيص " " بس. الاسم اللي على اليسار (زي title:) ما نمسوش.
//  - الكلمات اللي بين {} زي {count} أو {name} يتحط مكانها رقم أو اسم وقت العرض.
//    نقدر نحركها في الجملة، لكن ما نبدلش اسمها ولا نحذفها.
//  - لو الكلام فيه علامة " نكتبها \" (أو نستعمل « » بدلها).
//
//  بعد التعديل: ندمج في main، وCloudflare ينشر لوحده.
//
//  ملاحظة: أسماء الأقسام والمدن والمنتجات والإعلانات وبيانات المحل (واتساب، عنوان...)
//  مش هني. هذي تتعدل من لوحة التحكم.

export const texts = {
  // ─── عام: اسم المحل وأشياء تتكرر في كل مكان ─────────────────
  site: {
    name: "تاج الذهبية",
    titleDefault:  "تاج الذهبية",
    titleTemplate: "%s | تاج الذهبية", // %s يتحط مكانها اسم الصفحة
    description: "إكسسوارات، عطور، مكياج ومواد الزينة — توصيل لكل مدن ليبيا.",
    currency: "د.ل",
  },

  common: {
    retry: "عاود المحاولة",
    pageNotFound: "الصفحة هذي مش موجودة",
    noConnection: "مافيش اتصال، تأكد من الإنترنت وعاود",
    noPermission: "ماعندكش صلاحية",
    unexpectedError: "صار خطأ غير متوقع",
    notReady: "الجزء هذا مازال يتجهز، جرب بعد شوية",
    saved: "تم الحفظ",
    saving: "جاري الحفظ…",
    working: "…",
    save: "حفظ",
    add: "إضافة",
    edit: "تعديل",
    delete: "حذف",
    all: "الكل",
    visible: "ظاهر",
    hidden: "مخفي",
    optional: "اختياري",
    defaultVariant: "عادي", // اسم الخيار لما المنتج ماعنداش أحجام
    increase: "زيد",
    decrease: "نقص",
  },

  // عناوين الصفحات (اللي تطلع في تبويب المتصفح)
  pageTitles: {
    categories: "الأقسام",
    category: "القسم",
    product: "المنتج",
    search: "بحث",
    cart: "السلة",
    checkout: "إتمام الطلب",
    order: "طلبك",
    delivery: "أسعار التوصيل",
    offers: "العروض",
    favorites: "المفضلة",
    myOrders: "طلباتي",
    adminDefault: "الإدارة",
    adminTemplate: "%s | إدارة تاج الذهبية",
    adminLogin: "دخول الإدارة",
    adminDashboard: "الرئيسية",
    adminOrders: "الطلبات",
    adminOrder: "طلب",
    adminProducts: "المنتجات",
    adminNewProduct: "منتج جديد",
    adminEditProduct: "تعديل منتج",
    adminCategories: "الأقسام",
    adminBanners: "الإعلانات",
    adminCities: "المدن والتوصيل",
    adminReports: "التقارير",
    adminSettings: "الإعدادات",
    adminPrint: "طباعة الطلب",
  },

  // ════════════════ المتجر ════════════════

  header: {
    home: "الرئيسية",
    searchPlaceholder: "دوّر على عطر، ماركة، منتج…",
    search: "بحث",
    cart: "السلة",
    favorites: "المفضلة",
  },

  // الشريط اللي تحت في الموبايل
  bottomNav: {
    home: "الرئيسية",
    categories: "الأقسام",
    offers: "العروض",
    favorites: "المفضلة",
    cart: "السلة",
  },

  // زر الواتساب اللي فوق الصفحة في الركن
  whatsappButton: {
    label: "كلمنا على واتساب",
    // تحت زر السلة في صفحة المنتج
    askProduct: "اسأل على المنتج في واتساب",
    message: "السلام عليكم، عندي سؤال",
    // في صفحة المنتج الرسالة فيها اسم المنتج ورابطه
    productMessage: "السلام عليكم، نبي نسأل على: {name}\n{link}",
  },

  footer: {
    about: "إكسسوارات، عطور، مكياج ومواد الزينة. توصيل لكل مدن ليبيا.",
    contact: "تواصل معانا",
    whatsapp: "واتساب:",
    phone: "هاتف:",
    links: "روابط",
    allCategories: "كل الأقسام",
    deliveryPrices: "أسعار التوصيل",
    offers: "العروض",
    favorites: "المفضلة",
    myOrders: "طلباتي",
    instagram: "إنستغرام",
    facebook: "فيسبوك",
    // السطر اللي في آخر كل صفحة (المتجر ولوحة التحكم). {year} يتحط مكانها السنة
    copyright: "© {year} تاج الذهبية. كل الحقوق محفوظة.",
    madeBy: "صُنع بواسطة HYBARA",
    // زر يطلع في المتصفحات اللي تدعم تثبيت الموقع كتطبيق
    installApp: "ثبّت تطبيق تاج الذهبية على موبايلك",
  },

  // اللي يطلع في Google ولما حد يبعت رابط منتج أو قسم في واتساب (يحطه الـ Worker في worker/index.js)
  seo: {
    productDescription: "{name} بـ{price} من تاج الذهبية. توصيل لكل مدن ليبيا.",
    categoryDescription: "تسوق {name} من تاج الذهبية: عطور، مكياج وعناية. توصيل لكل مدن ليبيا.",
  },

  carousel: {
    slide: "الشريحة {n}",
  },

  home: {
    searchPlaceholder: "بحث",
    browseCategories: "شن تبي اليوم؟",
    hero: {
      title: "كل اللي يزيّنك في مكان واحد",
      subtitle: "ويوصلك لين باب بيتك",
      ctaCategories: "تسوّق الأقسام",
      cta: "تسوّق توا",
    },
    featured: "مختارات تاج الذهبية",
    offers: "عروض وتخفيضات",
    latest: "وصل جديد",
    seeAll: "عرض الكل",
    noProductsYet: "  قريباً...",
  },

  productCard: {
    new: "جديد",
    outOfStock: "نفذت الكمية",
    addToCart: "أضف للسلة",
    emptyList: "مافيش منتجات مازال",
  },

  offersPage: {
    title: "العروض والتخفيضات",
    empty: "مافيش عروض توا، تابعنا قريب",
  },

  favoritesPage: {
    title: "المفضلة",
    help: "المنتجات اللي عجبتك محفوظة في موبايلك هذا.",
    empty: "مازال ما حطيت شي في المفضلة. اضغط ♡ على أي منتج.",
    add: "زيد للمفضلة",
    remove: "شيل من المفضلة",
  },

  myOrdersPage: {
    title: "طلباتي",
    help: "الطلبات اللي درتها من الموبايل هذا.",
    empty: "مافيش طلبات من الموبايل هذا مازال.",
    otherDevice: "درت الطلب من موبايل ثاني؟ رابط الطلب يوصلك في رسالة الواتساب منا، ولا كلمنا ونبعتوهولك.",
    askWhatsapp: "اسأل على طلبك في واتساب",
    askMessage: "السلام عليكم، نبي نعرف حالة طلبي",
    itemCount: "{count} قطعة",
  },

  categoriesPage: {
    title: "كل الأقسام",
  },

  categoryPage: {
    notFound: "القسم هذا مش موجود",
    home: "الرئيسية",
    all: "الكل",
    productCount: "{count} منتج",
    sortNewest: "الأحدث",
    sortName: "الاسم",
  },

  productPage: {
    notFound: "المنتج هذا مش موجود",
    option: "الخيار",
    addToCart: "أضف للسلة",
    added: "تمت الإضافة",
    goToCart: "كمّل للسلة",
    outOfStock: "نفذت الكمية",
    description: "الوصف",
    related: "ممكن يعجبك!",
    photo: "صورة {n} من {total}",
    prevPhoto: "الصورة اللي قبل",
    nextPhoto: "الصورة اللي بعد",
    openPhoto: "كبّر الصورة",
    closePhoto: "سكّر",
  },

  searchPage: {
    placeholder: "اسم المنتج، الماركة، أو الباركود",
    results: "{count} نتيجة لـ «{q}»",
    noResults: "مالقيناش شيء، جرّب كلمة ثانية",
    noProducts: "مافيش منتجات مازال",
  },

  cart: {
    title: "السلة",
    empty: "السلة فاضية",
    startShopping: "ابدا التسوق",
    unavailable: "معاش متوفر — احذفه باش تكمل",
    remove: "حذف",
    subtotal: "المجموع",
    deliveryNote: "سعر التوصيل ينحسب حسب مدينتك في الخطوة الجاية.",
    checkout: "إتمام الطلب",
  },

  checkout: {
    title: "إتمام الطلب",
    empty: "السلة فاضية",
    backToStore: "ارجع للمتجر",
    yourInfo: "بياناتك",
    name: "الاسم",
    phone: "رقم الهاتف",
    phonePlaceholder: "091 234 5678",
    delivery: "التوصيل",
    city: "المدينة",
    chooseCity: "اختار المدينة",
    expectedDelivery: "مدة التوصيل المتوقعة: {time}",
    address: "العنوان بالتفصيل",
    addressPlaceholder: "المنطقة، الشارع، أقرب معلم",
    notes: "ملاحظات (اختياري)",
    paymentMethod: "طريقة الدفع",
    summary: "ملخص الطلب",
    subtotal: "المجموع",
    deliveryFee: "التوصيل",
    total: "الإجمالي",
    submit: "أكّد الطلب",
    submitting: "جاري الإرسال…",
    confirmNote: "بنكلموك على رقمك باش نأكدوا الطلب قبل الشحن.",
    errName: "اكتب اسمك",
    errPhone: "رقم الهاتف غير صحيح (مثال: 0912345678)",
    errCity: "اختار المدينة",
    errAddress: "اكتب العنوان بالتفصيل",
  },

  // طرق الدفع في صفحة إتمام الطلب
  paymentOptions: {
    cod: { label: "الدفع عند الاستلام", hint: "كاش للمندوب لما يوصلك الطلب" },
    sadad: { label: "سداد", hint: "قريباً" },
    edfali: { label: "ادفعلي", hint: "قريباً" },
    local_card: { label: "بطاقة مصرفية محلية", hint: "قريباً" },
  },

  orderPage: {
    notFound: "الطلب هذا مش موجود",
    received: "وصلنا طلبك",
    orderNumber: "رقم الطلب",
    willCall: "— بنكلموك قريب للتأكيد.",
    status: "الحالة",
    deliveryTo: "التوصيل إلى {city}",
    paymentMethod: "طريقة الدفع",
    total: "الإجمالي",
    whatsappMessage: "السلام عليكم، بخصوص طلبي رقم #{number}",
    contactWhatsapp: "تواصل معانا على واتساب",
    allMyOrders: "كل طلباتي",
    delivered: "وصلك طلبك",
  },

  deliveryPage: {
    title: "أسعار التوصيل",
  },

  // ════════════════ حالات الطلب والدفع ════════════════

  orderStatus: {
    new: "جديد",
    confirmed: "مؤكد",
    preparing: "قيد التجهيز",
    shipped: "مع المندوب",
    delivered: "تم التسليم",
    cancelled: "ملغي",
    returned: "مرجّع",
  },

  paymentMethod: {
    cod: "الدفع عند الاستلام",
    sadad: "سداد",
    edfali: "ادفعلي",
    local_card: "بطاقة مصرفية محلية",
  },

  paymentStatus: {
    pending: "لم يُدفع",
    paid: "مدفوع",
    failed: "فشل",
    refunded: "مسترجع",
  },

  // ════════════════ رسائل الأخطاء ════════════════
  // اللي تجي من قاعدة البيانات (supabase/02_functions.sql) والصور

  errors: {
    no_permission: "ماعندكش صلاحية",
    push_setup_invalid: "صار مشكل في تفعيل الإشعارات، عاود جرّب",
    push_not_setup: "فعّل الإشعارات الأول",
    name_required: "اكتب اسمك",
    phone_invalid: "رقم الهاتف غير صحيح (مثال: 0912345678)",
    address_required: "اكتب العنوان بالتفصيل",
    payment_unavailable: "طريقة الدفع غير متاحة",
    cart_empty: "السلة فاضية",
    city_required: "اختار مدينة ",
    quantity_invalid: "الكمية غير صحيحة",
    product_unavailable: "فيه منتج في السلة معاش متوفر، حدّث السلة",
    not_enough_stock: "الكمية المتوفرة من «{name}» أقل من المطلوب",
    order_not_found: "الطلب مش موجود",
    order_cannot_reactivate: "الطلب الملغي أو المرجّع مايرجعش نشط، دير طلب جديد",
    product_name_required: "اكتب اسم المنتج",
    category_required: "اختار القسم",
    variant_required: "لازم خيار واحد على الأقل (السعر)",
    variant_duplicate: "فيه خيارين بنفس الاسم",
    product_not_found: "المنتج مش موجود",
    price_invalid: "السعر لازم يكون رقم",
    sale_price_invalid: "سعر التخفيض لازم يكون أقل من السعر الأصلي",
    category_name_required: "اكتب اسم القسم",
    category_self_parent: "القسم مايكونش تحت نفسه",
    category_two_levels: "الأقسام مستويين بس: رئيسي وفرعي",
    category_has_children: "القسم هذا عنده أقسام فرعية، مايجيش يكون فرعي",
    category_slug_taken: "الرابط (slug) هذا مستعمل لقسم ثاني",
    category_not_empty: "ماينحذفش لأن فيه منتجات أو أقسام فرعية. تقدر تخفيه",
    banner_link_invalid: "الرابط لازم يبدا بـ / أو https://",
    banner_empty: "حط صورة أو عنوان للإعلان",
    city_name_required: "اكتب اسم المدينة",
    city_fee_required: "اكتب سعر التوصيل",
    city_exists: "المدينة هذي موجودة في نفس المنطقة",
    region_name_required: "اكتب اسم المنطقة",
    region_exists: "المنطقة هذي موجودة قبل",
    admin_user_not_found: "مافيش حساب بالإيميل هذا. ديره الاول من Supabase ← Authentication ← Add user",
    cannot_remove_self: "ماتقدرش تحذف حسابك",
    image_type: "نوع الصورة لازم يكون JPG أو PNG أو WEBP",
    image_size: "حجم الصورة أكبر من 5 ميغا",
    image_upload: "ماقدرتش نرفع الصورة: {reason}",
  },

  // ════════════════ لوحة التحكم ════════════════

  admin: {
    panel: "لوحة التحكم",
    viewStore: "عرض المتجر",
    logout: "خروج",

    nav: {
      dashboard: "الرئيسية",
      orders: "الطلبات",
      products: "المنتجات",
      categories: "الأقسام",
      banners: "الإعلانات",
      cities: "المدن والتوصيل",
      reports: "التقارير",
      settings: "الإعدادات",
    },

    login: {
      subtitle: "لوحة التحكم",
      email: "البريد",
      password: "كلمة السر",
      submit: "دخول",
      submitting: "جاري الدخول…",
      wrong: "البريد أو كلمة السر غلط",
      notAdmin: "الحساب هذا مش مسجل كأدمن",
      welcome: "أهلاً",
    },

    dashboard: {
      title: "الرئيسية",
      newOrders: "طلبات جديدة تستنى",
      today: "مبيعات اليوم",
      month: "مبيعات آخر 30 يوم",
      monthOrders: "طلبات آخر 30 يوم",
      recentOrders: "آخر الطلبات",
      all: "الكل",
      noOrders: "ما فيش طلبات مازال",
    },

    orders: {
      title: "الطلبات",
      all: "الكل",
      searchPlaceholder: "رقم الطلب، الاسم، أو رقم الموبايل",
      empty: "مافيش طلبات",
      colCustomer: "الزبون",
      colCity: "المدينة",
      colTotal: "الإجمالي",
      colPayment: "الدفع",
      colStatus: "الحالة",
      colDate: "التاريخ",
      itemCount: "{count} صنف",
    },

    order: {
      notFound: "الطلب مش موجود",
      back: "→ الطلبات",
      title: "طلب #{number}",
      colItem: "الصنف",
      colQty: "الكمية",
      colPrice: "السعر",
      colTotal: "المجموع",
      subtotal: "المجموع",
      deliveryTo: "التوصيل ({city})",
      discount: "خصم",
      total: "الإجمالي",
      customer: "الزبون",
      customerNote: "ملاحظة الزبون: {note}",
      confirmWhatsapp: "تأكيد بواتساب",
      call: "اتصال",
      status: "حالة الطلب",
      statusNote: "الإلغاء أو الإرجاع يرجّع الكميات للمخزون تلقائي.",
      payment: "الدفع: {method}",
      adminNote: "ملاحظة داخلية",
      adminNotePlaceholder: "رقم الشحنة، ملاحظات المندوب…",
      updated: "تم تحديث الطلب",
      print: "طباعة البوليصة",
      messages: "رسائل واتساب للزبون",
      msgShipped: "طلع مع المندوب",
      msgDelivered: "وصل الطلب",
      // رسالة «طلع مع المندوب»
      shippedMessage: "السلام عليكم {name}، طلبكم رقم #{number} طلع مع المندوب لـ{city}. جهزوا {total} للمندوب. تقدروا تتابعوه هني:\n{link}",
      // رسالة بعد التسليم
      deliveredMessage: "السلام عليكم {name}، نتمنوا طلبكم #{number} عجبكم! شكراً لاختياركم تاج الذهبية.",
      // رسالة تأكيد الطلب اللي تتبعت للزبون على واتساب. كل سطر بروحه
      whatsapp: {
        greeting: "السلام عليكم {name}، معاكم محل تاج الذهبية.",
        about: "بخصوص طلبكم رقم #{number}:",
        total: "الإجمالي مع التوصيل: {total}",
        address: "العنوان: {city} — {address}",
        question: "نأكدوا الطلب؟",
      },
    },

    products: {
      title: "المنتجات",
      newProduct: "+ منتج جديد",
      searchPlaceholder: "بحث بالاسم، الماركة، SKU، الباركود",
      allCategories: "كل الأقسام",
      allStatuses: "كل الحالات",
      filter: "تصفية",
      empty: "مافيش منتجات.",
      addFirst: "ضيف أول منتج",
      colProduct: "المنتج",
      colCategory: "القسم",
      colPrice: "السعر",
      colStock: "التوفر",
      available: "متوفر",
      soldOut: "خالص",
      partlyAvailable: "{count} من {total} متوفرين",
      colStatus: "الحالة",
      variantCount: " · {count} خيارات",
      added: "تمت إضافة المنتج",
    },

    productForm: {
      name: "اسم المنتج",
      category: "القسم",
      choose: "اختار",
      categoryGeneral: "{name} (عام)",
      description: "الوصف",
      descriptionPlaceholder: "المكونات، طريقة الاستعمال، نوع البشرة…",
      pricesTitle: "السعر والخيارات",
      pricesHelp: "لو المنتج عنده أحجام أو درجات لون، زيد خيار لكل وحدة. لو ماعنداش، خلّي خانة الاسم فاضية.",
      addVariant: "خيار",
      variantName: "اسم الخيار",
      variantNamePlaceholder: "100 مل / درجة 220",
      price: "السعر (د.ل)",
      salePrice: "سعر التخفيض",
      saleEnds: "التخفيض لين تاريخ",
      sku: "SKU",
      barcode: "باركود",
      deleteVariant: "حذف الخيار",
      deleteVariantConfirm: "نحذفوا الخيار هذا؟",
      images: "الصور",
      addImages: "إضافة صور",
      tags: "وسوم (مفصولة بفاصلة)",
      tagsPlaceholder: "أصلي، هدية، تريند، صيفي",
      slug: "رابط المنتج (اختياري)",
      slugPlaceholder: "يتفعّل تلقائي من الاسم",
      status: "الحالة",
      statusActive: "ظاهر في المتجر",
      statusHidden: "مخفي",
      available: "متوفر (لو خلص، شيل الصح والزبون يشوف «نفذت الكمية»)",
      featured: "يظهر في «مختارات تاج الذهبية»",
      submitNew: "إضافة المنتج",
      submitEdit: "حفظ التعديلات",
    },

    editProduct: {
      notFound: "المنتج مش موجود",
      saved: "تم حفظ التعديلات",
      created: "تمت إضافة المنتج.",
      viewInStore: "شوفه في المتجر",
      images: "الصور",
      cover: "الرئيسية",
      makeCover: "اجعلها رئيسية",
      deleteImageConfirm: "حذف الصورة؟",
      deleteTitle: "حذف المنتج",
      deleteHelp: "الطلبات القديمة تقعد محفوظة باسم المنتج. لو تبي توقف بيعه بس، خليه «مخفي».",
      deleteConfirm: "حذف المنتج نهائياً مع صوره ومخزونه؟",
      deleteButton: "حذف نهائي",
    },



    categories: {
      title: "الأقسام",
      new: "+ قسم جديد",
      productCount: "{count} منتج",
      deleteConfirm: "حذف قسم «{name}»؟",
      deleteButton: "حذف القسم",
      cannotDelete: "مايتحذفش لأن فيه منتجات أو أقسام فرعية. تقدر تخفيه.",
      saved: "تم حفظ القسم",
      name: "الاسم",
      parent: "تحت قسم",
      noParent: "— قسم رئيسي —",
      slug: "رابط (slug)",
      slugPlaceholder: "تلقائي",
      sortOrder: "الترتيب",
      image: "صورة",
    },


    banners: {
      title: "الإعلانات (شرائح الصفحة الرئيسية)",
      help: "الإعلانات تظهر فوق في الصفحة الرئيسية بالترتيب وتتحرك يمين ويسار. الكلام يطلع على اليمين، والصورة على اليسار: صورة منتج واضحة، والأحسن مربعة (1000×1000). لو حطيت رابط يطلع زر «تسوّق توا».",
      fallbackSlide: "لو ما فيش ولا إعلان ظاهر، تطلع الشريحة هذي:",
      new: "+ إعلان جديد",
      deleteConfirm: "حذف الإعلان؟",
      saved: "تم حفظ الإعلان",
      image: "الصورة",
      bannerTitle: "العنوان",
      titlePlaceholder: "تخفيضات الصيف",
      subtitle: "نص صغير",
      subtitlePlaceholder: "لين 30% على العطور",
      link: "الرابط لما يضغط عليه",
      bgColor: "لون الخلفية",
      sortOrder: "الترتيب",
    },

    cities: {
      title: "المدن وأسعار التوصيل",
      saved: "تم",
      added: "تمت إضافة المدينة",
      regionAdded: "تمت إضافة المنطقة",
      price: "السعر",
      deliveryTime: "مدة التوصيل",
      active: "مفعّل",
      deleteConfirm: "حذف {name}؟",
      newCity: "مدينة جديدة",
      deliveryTimePlaceholder: "2-3 أيام",
      addCity: "+ إضافة",
      newRegion: "منطقة جديدة",
      addRegion: "إضافة منطقة",
    },

    reports: {
      title: "التقارير",
      range7: "آخر 7 أيام",
      range30: "آخر 30 يوم",
      range90: "آخر 3 شهور",
      range365: "آخر سنة",
      revenue: "المبيعات (بدون توصيل)",
      orders: "عدد الطلبات",
      cancelled: "ملغي / مرجّع",
      daily: "المبيعات اليومية",
      last30: "(آخر 30 يوم)",
      dayTooltip: "{date} · {revenue} · {orders} طلب",
      top: "الأكثر مبيعاً",
      noSales: "مافيش مبيعات",
      byCity: "الطلبات حسب المدينة",
      noOrders: "مافيش طلبات",
    },

    // ورقة الطلب اللي تتلصق على الكيس (A5)
    print: {
      button: "اطبع",
      back: "رجوع",
      order: "طلب #{number}",
      date: "التاريخ",
      customer: "الزبون",
      phone: "الهاتف",
      address: "العنوان",
      notes: "ملاحظة",
      item: "الصنف",
      qty: "الكمية",
      price: "السعر",
      subtotal: "المجموع",
      delivery: "التوصيل",
      discount: "خصم",
      total: "الإجمالي",
      collect: "المطلوب من الزبون",
      paid: "مدفوع",
      thanks: "شكراً لاختياركم تاج الذهبية ♡",
    },



    settings: {
      title: "الإعدادات",
      saved: "تم حفظ الإعدادات",
      store: "بيانات المحل",
      whatsapp: "رقم واتساب (يظهر للزبون)",
      phone: "رقم الهاتف",
      address: "العنوان",
      instagram: "رابط إنستغرام",
      facebook: "رابط فيسبوك",
      backup: "نسخة احتياطية",
      backupHelp: "ملف فيه كل المنتجات والأقسام والطلبات والمدن والإعدادات. خزّنه في مكان آمن او ابعته لــ هيبه  (Google Drive مثلاً). الصور ماتدخلش في الملف.",
      backupButton: "تحميل نسخة احتياطية",
      changePassword: "تغيير كلمة السر",
      newPassword: "الجديدة",
      change: "تغيير",
      passwordTooShort: "كلمة السر الجديدة لازم 8 حروف على الأقل",
      passwordChanged: "تم تغيير كلمة السر",
      admins: "حسابات الإدارة",
      owner: "مدير",
      staff: "موظف",
      removeConfirm: "حذف حساب {name}؟",
      addHelp: "أول حاجة تدير الحساب في Supabase ← Authentication ← Users ← Add user، وبعدها تزيده هني بنفس الإيميل.",
      name: "الاسم",
      email: "البريد",
      role: "الصلاحية",
      roleStaff: "موظف (طلبات ومنتجات)",
      roleOwner: "مدير (كل شي)",
      addAdmin: "إضافة حساب",
      adminAdded: "تمت إضافة الحساب",
      push: {
        title: "إشعارات الطلبات الجديدة",
        help: "أول ما يتسجل طلب جديد يجيك إشعار على الموبايل هذا، حتى لو الموقع مسكّر. فعّلها من كل موبايل تبي يوصله الإشعار.",
        enable: "فعّل الإشعارات",
        disable: "وقّف الإشعارات على الموبايل هذا",
        test: "جرّب إشعار",
        on: "الإشعارات شغالة على الموبايل هذا",
        devices: "الموبايلات المفعّلة: {count}",
        enabled: "تمام! جرّب إشعار باش تتأكد إنه يوصل",
        disabled: "وقفت الإشعارات على الموبايل هذا",
        testSent: "تبعت. لو ما وصلكش خلال دقيقة، شوف إعدادات الإشعارات في الموبايل",
        testNoDevices: "ما فيش ولا موبايل مفعّل",
        unsupported: "المتصفح هذا ما يدعمش الإشعارات. جرّب Chrome على أندرويد، أو Safari على الآيفون.",
        iosHint: "في الآيفون: افتح الموقع في Safari ← زر المشاركة ← «إضافة إلى الشاشة الرئيسية»، وبعدها افتحه من الأيقونة وادخل هني وفعّلها (يلزم iOS 16.4 أو أحدث).",
        denied: "الإشعارات مقفولة للموقع هذا من المتصفح. افتح إعدادات الموقع في المتصفح وخلّي الإشعارات «سماح»، وبعدها ارجع هني.",
        notDeployed: "الإشعارات مازالت ما تجهزتش في Supabase (الدالة notify-new-order). كلّم هيبه.",
        jwtOn: "الدالة notify-new-order محتاجة يتطفى فيها «Enforce JWT verification». كلّم هيبه.",
      },
    },
  },
};

/** يحط القيم مكان {الاسم} في النص. مثال: fill("باقي {count} بس", { count: 3 }) ← "باقي 3 بس" */
export function fill(text: string, values: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (m, k: string) => (k in values ? String(values[k]) : m));
}
