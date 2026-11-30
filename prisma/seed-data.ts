/**
 * Seed reference data. Everything here is SAMPLE content for demonstration:
 * prices, fees, cutoffs, contact details and policy text must be confirmed by the business.
 */

export const CATEGORIES = [
  { slug: "cakes", name: "Cakes", nameAr: "الكيك", type: "cake", sort: 2, description: "Celebration cakes, made to order by our cake studio.", descriptionAr: "كيك المناسبات، يُصنع حسب الطلب في استوديو الكيك لدينا." },
  { slug: "flowers", name: "Flowers", nameAr: "الزهور", type: "flowers", sort: 3, description: "Fresh, hand-tied flowers for every moment.", descriptionAr: "زهور طازجة منسّقة يدويًا لكل لحظة." },
  { slug: "hampers", name: "Hampers", nameAr: "سلال الهدايا", type: "hamper", sort: 1, description: "Curated hamper collections for clients, teams and loved ones.", descriptionAr: "مجموعات سلال هدايا منتقاة للعملاء وفرق العمل والأحبة." },
  { slug: "bundles", name: "Bundles", nameAr: "الباقات المجمّعة", type: "bundle", sort: 4, description: "Cake, flowers and a personalised card — thoughtfully paired.", descriptionAr: "كيك وزهور وبطاقة مخصّصة — منسّقة بعناية." },
  // Cakes
  { slug: "signature-cakes", name: "Signature", nameAr: "توقيع مونارك", parent: "cakes", type: "cake" },
  { slug: "celebration-cakes", name: "Celebration", nameAr: "كيك الاحتفالات", parent: "cakes", type: "cake" },
  { slug: "mini-cakes", name: "Mini & Individual", nameAr: "كيك صغير وفردي", parent: "cakes", type: "cake" },
  { slug: "corporate-cakes", name: "Corporate (logo cakes)", nameAr: "كيك الشركات (بالشعار)", parent: "cakes", type: "cake" },
  { slug: "custom-cakes", name: "Custom cake enquiry", nameAr: "طلب كيك مخصّص", parent: "cakes", type: "cake", isEnquiry: true },
  { slug: "dietary-cakes", name: "Dietary", nameAr: "خيارات غذائية", parent: "cakes", type: "cake" },
  // Flowers
  { slug: "bouquets", name: "Bouquets", nameAr: "باقات الزهور", parent: "flowers", type: "flowers" },
  { slug: "box-of-flowers", name: "Box of Flowers", nameAr: "صندوق الزهور", parent: "flowers", type: "flowers" },
  { slug: "flower-vases", name: "Vases & Arrangements", nameAr: "مزهريات وتنسيقات", parent: "flowers", type: "flowers" },
  { slug: "roses", name: "Roses", nameAr: "الورود", parent: "flowers", type: "flowers" },
  { slug: "tulips", name: "Tulips", nameAr: "التوليب", parent: "flowers", type: "flowers" },
  { slug: "luxury-flowers", name: "Premium & Luxury", nameAr: "فاخرة ومميّزة", parent: "flowers", type: "flowers" },
  { slug: "plants", name: "Plants & Orchids", nameAr: "نباتات وأوركيد", parent: "flowers", type: "flowers" },
  // Hampers
  { slug: "festive-hampers", name: "Festive", nameAr: "سلال المواسم", parent: "hampers", type: "hamper" },
  { slug: "gourmet-hampers", name: "Gourmet", nameAr: "سلال الذوّاقة", parent: "hampers", type: "hamper" },
  { slug: "executive-hampers", name: "Executive & VIP", nameAr: "التنفيذية وكبار الضيوف", parent: "hampers", type: "hamper" },
  { slug: "keepsake-hampers", name: "Keepsake & Décor", nameAr: "تذكارات وديكور", parent: "hampers", type: "hamper" },
  // Bundles
  { slug: "cake-flowers", name: "Cake + Flowers", nameAr: "كيك + زهور", parent: "bundles", type: "bundle" },
  { slug: "cake-flowers-card", name: "Cake + Flowers + Card", nameAr: "كيك + زهور + بطاقة", parent: "bundles", type: "bundle" },
  { slug: "hamper-flowers", name: "Hamper + Flowers", nameAr: "سلة + زهور", parent: "bundles", type: "bundle" },
  { slug: "gift-addons", name: "Gift add-ons", nameAr: "إضافات الهدايا", parent: "bundles", type: "addon" },
] as const;

export const COLLECTIONS = [
  { slug: "client-appreciation", name: "Client Appreciation", nameAr: "تقدير العملاء", corporate: true, description: "Considered thank-yous that strengthen relationships.", descriptionAr: "شكر مدروس يعزّز العلاقات." },
  { slug: "employee-welcome", name: "Employee Welcome", nameAr: "ترحيب الموظفين", corporate: true, description: "Onboarding gifts that make day one memorable.", descriptionAr: "هدايا ترحيب تجعل اليوم الأول لا يُنسى." },
  { slug: "executive-vip", name: "Executive & VIP", nameAr: "التنفيذيون وكبار الضيوف", corporate: true, description: "For visiting executives, delegations and board members.", descriptionAr: "لكبار التنفيذيين والوفود وأعضاء مجالس الإدارة." },
  { slug: "conference", name: "Conferences & Speakers", nameAr: "المؤتمرات والمتحدثون", corporate: true, description: "Speaker gifts, delegate welcomes and event tables.", descriptionAr: "هدايا المتحدثين وترحيب المشاركين وطاولات الفعاليات." },
  { slug: "ramadan-eid", name: "Ramadan & Eid", nameAr: "رمضان والعيد", corporate: true, description: "Elegant, halal-conscious gifting for the holy month and Eid.", descriptionAr: "هدايا راقية تراعي الحلال للشهر الفضيل والعيد." },
  { slug: "national-day", name: "UAE National Day", nameAr: "اليوم الوطني", corporate: true, description: "Celebrate the Union with your teams and partners.", descriptionAr: "احتفلوا بعيد الاتحاد مع فرقكم وشركائكم." },
  { slug: "festive", name: "Festive Season", nameAr: "موسم الأعياد", corporate: true, description: "Christmas and New Year gifting, beautifully presented.", descriptionAr: "هدايا الميلاد ورأس السنة بتقديم أنيق." },
  { slug: "wellness", name: "Wellness", nameAr: "العافية", corporate: true, description: "Restorative gifts for busy teams.", descriptionAr: "هدايا تبعث على الاسترخاء لفرق العمل المشغولة." },
  { slug: "gourmet", name: "Gourmet", nameAr: "الذوّاقة", corporate: true, description: "Fine food and treats, generously curated.", descriptionAr: "أطايب ومأكولات فاخرة منتقاة بسخاء." },
  { slug: "sustainable", name: "Sustainable", nameAr: "مستدامة", corporate: true, description: "Reusable packaging and thoughtful sourcing.", descriptionAr: "تغليف قابل لإعادة الاستخدام ومصادر مدروسة." },
  { slug: "alcohol-free", name: "Alcohol-free", nameAr: "خالية من الكحول", corporate: true, description: "Every item alcohol-free — suitable for all recipients.", descriptionAr: "جميع المحتويات خالية من الكحول — مناسبة للجميع." },
] as const;

export const OCCASIONS = [
  ["birthday", "Birthday", "عيد ميلاد", false],
  ["anniversary", "Anniversary", "ذكرى سنوية", false],
  ["congratulations", "Congratulations", "تهانينا", false],
  ["thank-you", "Thank You", "شكرًا", false],
  ["get-well", "Get Well", "تمنيات بالشفاء", false],
  ["new-baby", "New Baby", "مولود جديد", false],
  ["eid", "Eid", "العيد", true],
  ["ramadan", "Ramadan", "رمضان", true],
  ["national-day", "UAE National Day", "اليوم الوطني", true],
  ["christmas", "Christmas", "عيد الميلاد", true],
  ["new-year", "New Year", "رأس السنة", true],
  ["diwali", "Diwali", "ديوالي", true],
  ["valentines", "Valentine's", "عيد الحب", false],
  ["mothers-day", "Mother's Day", "عيد الأم", false],
  ["corporate-events", "Corporate events", "فعاليات الشركات", true],
] as const;

/** June Flowers category → Monarch category / occasion (editable in Admin → Partner sync → Mapping). */
export const JUNE_MAPPING: Record<string, { category?: string; occasion?: string; ignore?: boolean }> = {
  flowers: { category: "flowers" },
  "hand-bouquet": { category: "bouquets" },
  "small-bouquet": { category: "bouquets" },
  "large-bouquet-collection": { category: "luxury-flowers" },
  "flower-bouquet-for-wedding": { category: "bouquets" },
  "bridal-bouquet": { category: "bouquets" },
  "box-of-flowers": { category: "box-of-flowers" },
  "flower-in-a-box": { category: "box-of-flowers" },
  "heart-shape": { category: "box-of-flowers" },
  rose: { category: "roses" },
  roses: { category: "roses" },
  "spray-rose-baby-rose": { category: "roses" },
  "single-rose": { category: "roses" },
  "luxury-bouquets": { category: "luxury-flowers" },
  "forever-rose": { category: "luxury-flowers" },
  "special-arrangments": { category: "luxury-flowers" },
  "table-centrepieces": { category: "flower-vases" },
  "flower-arrangements-dubai": { category: "flower-vases" },
  "flower-arrangements-in-wood": { category: "flower-vases" },
  "table-decoration": { category: "flower-vases" },
  "indoor-decoration": { category: "flower-vases" },
  orchids: { category: "plants" },
  cymbidium: { category: "plants" },
  "flower-combo": { category: "bundles" },
  "flower-combo-shop-by-category": { category: "bundles" },
  "flower-with-chocolates": { category: "bundles" },
  birthday: { occasion: "birthday" },
  anniversary: { occasion: "anniversary" },
  "thank-you": { occasion: "thank-you" },
  "get-well-soon": { occasion: "get-well" },
  "new-born-baby": { occasion: "new-baby" },
  graduation: { occasion: "congratulations" },
  "grand-opening": { occasion: "corporate-events" },
  events: { occasion: "corporate-events" },
  eid: { occasion: "eid" },
  "eid-flowers-gifts": { occasion: "eid" },
  "eid-al-adha": { occasion: "eid" },
  "mothers-day": { occasion: "mothers-day" },
  "uae-mothers-day": { occasion: "mothers-day" },
  "new-year": { occasion: "new-year" },
  "diwali-gifts": { occasion: "diwali" },
  "christmas-collections": { occasion: "christmas" },
  "love-and-romance": { occasion: "valentines" },
  // Not used for Monarch navigation
  deals: { ignore: true },
  "june-deals": { ignore: true },
  "online-flower-delivery": { ignore: true },
  "shop-all": { ignore: true },
  occasion: { ignore: true },
  "special-occasion": { ignore: true },
  "everyday-occasions": { ignore: true },
  "flower-delivery-uae": { ignore: true },
  "flower-delivery-dubai": { ignore: true },
  "flower-delivery-abu-dhabi": { ignore: true },
  "flower-delivery-sharjah": { ignore: true },
  "flower-delivery-ajman": { ignore: true },
  "flower-delivery-al-ain": { ignore: true },
  "flower-delivery-fujairah": { ignore: true },
  "flower-delivery-ras-al-khaimah": { ignore: true },
  "flower-delivery-umm-al-quwain": { ignore: true },
};

export const ZONES = [
  { emirate: "dubai", name: "Dubai", nameAr: "دبي", feeFils: 3000, freeOverFils: 30000, sameDayCutoff: "14:00", minLeadHours: 0, dailyCapacity: 40 },
  { emirate: "abu_dhabi", name: "Abu Dhabi", nameAr: "أبوظبي", feeFils: 4500, freeOverFils: 50000, sameDayCutoff: "12:00", minLeadHours: 0, dailyCapacity: 25 },
  { emirate: "sharjah", name: "Sharjah", nameAr: "الشارقة", feeFils: 3500, freeOverFils: 35000, sameDayCutoff: "13:00", minLeadHours: 0, dailyCapacity: 25 },
  { emirate: "ajman", name: "Ajman", nameAr: "عجمان", feeFils: 4000, freeOverFils: 40000, sameDayCutoff: "12:00", minLeadHours: 0, dailyCapacity: 15 },
];

export const SLOTS = [
  { label: "10:00 – 14:00", startTime: "10:00", endTime: "14:00" },
  { label: "14:00 – 18:00", startTime: "14:00", endTime: "18:00" },
  { label: "18:00 – 22:00", startTime: "18:00", endTime: "22:00" },
];

interface HamperSeed {
  slug: string;
  name: string;
  nameAr: string;
  images: string[];
  price: number; // AED
  priceIsPlaceholder: boolean;
  short: string;
  shortAr: string;
  inside: { item: string; brand?: string; qty?: string }[];
  categories: string[];
  collections: string[];
  occasions: string[];
  suitableFor: string[];
  dietary?: string[];
  bestSeller?: boolean;
  newArrival?: boolean;
  featured?: boolean;
  tiers?: { minQty: number; price: number }[];
  minCorporateQty?: number;
}

const XMAS = ["christmas", "new-year", "corporate-events"];

/** Monarch's own festive hamper collection — from the supplied photography. */
export const HAMPERS: HamperSeed[] = [
  {
    slug: "golden-lux-hamper",
    name: "Golden Lux Hamper",
    nameAr: "سلة جولدن لوكس",
    images: ["hamper15.jpeg", "hamper8.jpeg", "hamper19.jpeg"],
    price: 395,
    priceIsPlaceholder: true,
    short: "A generous festive hamper in metallic rouge, finished with a bronze satin bow.",
    shortAr: "سلة احتفالية سخيّة بلون أحمر معدني، تزيّنها فيونكة ساتان برونزية.",
    inside: [
      { item: "Sparkling white grape drink (non-alcoholic)", brand: "Galaxy" },
      { item: "Rich plum cake, gift tin" },
      { item: "Cereal cookies", brand: "Dr. Körner" },
      { item: "Instant coffee, Rich Aroma", brand: "Davidoff" },
      { item: "Gingerbread biscuit" },
      { item: "Ceramic mug" },
    ],
    categories: ["hampers", "festive-hampers", "gourmet-hampers"],
    collections: ["festive", "client-appreciation", "gourmet"],
    occasions: XMAS,
    suitableFor: ["client_appreciation", "team_gifting", "festive"],
    bestSeller: true,
    featured: true,
    tiers: [
      { minQty: 25, price: 375 },
      { minQty: 100, price: 355 },
    ],
    minCorporateQty: 10,
  },
  {
    slug: "nutcracker-keepsake-drum",
    name: "Nutcracker Keepsake Drum",
    nameAr: "أسطوانة كسّارة البندق التذكارية",
    images: ["hamper18.jpeg", "hamper11.jpeg"],
    price: 520,
    priceIsPlaceholder: true,
    short: "A clear keepsake drum with a hand-painted nutcracker, velvet pouches and festive treats.",
    shortAr: "أسطوانة شفافة تذكارية مع كسّارة بندق مرسومة يدويًا وأكياس مخملية وحلوى احتفالية.",
    inside: [
      { item: "Wooden nutcracker figure" },
      { item: "Porcelain mug" },
      { item: "Velvet gift pouches with treats", qty: "2" },
      { item: "Sparkling grape drink (non-alcoholic — confirm)", brand: "Galaxy" },
      { item: "Glass baubles" },
    ],
    categories: ["hampers", "festive-hampers", "keepsake-hampers"],
    collections: ["festive", "executive-vip"],
    occasions: XMAS,
    suitableFor: ["vip", "executive", "festive"],
    featured: true,
    newArrival: true,
  },
  {
    slug: "christmas-carousel-tin",
    name: "Christmas Carousel Tin",
    nameAr: "علبة الكاروسيل الاحتفالية",
    images: ["hamper12.jpeg", "hamper10.jpeg"],
    price: 345,
    priceIsPlaceholder: true,
    short: "A collectable carousel tin with artisan sweets, macarons and a rich plum cake.",
    shortAr: "علبة كاروسيل قابلة للاقتناء مع حلويات حِرفية وماكرون وكيك البرقوق.",
    inside: [
      { item: "Collectable carousel tin" },
      { item: "Almond macarons", qty: "box" },
      { item: "Millionaire bars", qty: "box" },
      { item: "Swiss chocolate bar", brand: "Toblerone" },
      { item: "Rich plum cake, gift tin" },
      { item: "Gingerbread biscuits", qty: "2" },
    ],
    categories: ["hampers", "festive-hampers", "keepsake-hampers"],
    collections: ["festive", "client-appreciation"],
    occasions: XMAS,
    suitableFor: ["client_appreciation", "family", "festive"],
    bestSeller: true,
  },
  {
    slug: "orchid-pearl-mirror-tray",
    name: "Orchid & Pearl Mirror Tray",
    nameAr: "صينية المرآة بالأوركيد واللؤلؤ",
    images: ["hamper14.jpeg"],
    price: 680,
    priceIsPlaceholder: true,
    short: "A statement mirrored tray of apothecary jars, gilded orchids and taper candles.",
    shortAr: "صينية مرآة لافتة مع برطمانات زجاجية وأوركيد مذهّب وشموع رفيعة.",
    inside: [
      { item: "Mirrored serving tray" },
      { item: "Glass apothecary jars with sweets", qty: "3" },
      { item: "Sparkling drink (confirm non-alcoholic)" },
      { item: "Taper candles", qty: "2" },
      { item: "Gold reindeer accents", qty: "2" },
      { item: "Decorative orchids and frosted pine" },
    ],
    categories: ["hampers", "executive-hampers", "keepsake-hampers"],
    collections: ["executive-vip", "festive"],
    occasions: XMAS,
    suitableFor: ["vip", "executive", "home"],
    featured: true,
  },
  {
    slug: "velvet-pine-centrepiece",
    name: "Velvet Pine Centrepiece",
    nameAr: "قطعة الصنوبر المخملية",
    images: ["hamper16.jpeg", "hamper17.jpeg"],
    price: 420,
    priceIsPlaceholder: true,
    short: "A crate of fresh-look pine, velvet baubles and fine chocolate around a gilded charger.",
    shortAr: "صندوق خشبي بأغصان الصنوبر وكرات مخملية وشوكولاتة فاخرة حول طبق مذهّب.",
    inside: [
      { item: "Wooden crate with velvet bow" },
      { item: "Gold charger plate" },
      { item: "Fine chocolate bar" },
      { item: "Hazelnut pralines", brand: "Ferrero Rocher" },
      { item: "Velvet baubles and pine cones" },
    ],
    categories: ["hampers", "festive-hampers", "keepsake-hampers"],
    collections: ["festive", "executive-vip", "sustainable"],
    occasions: XMAS,
    suitableFor: ["vip", "office_reception", "festive"],
    newArrival: true,
  },
  {
    slug: "evergreen-velvet-box",
    name: "Evergreen Velvet Box",
    nameAr: "صندوق إيفرغرين المخملي",
    images: ["hamper6.jpeg"],
    price: 260,
    priceIsPlaceholder: true,
    short: "Forest-green keepsake box with dark chocolate, pretzels and dried citrus.",
    shortAr: "صندوق تذكاري بلون أخضر الغابة مع شوكولاتة داكنة وبريتزل وحمضيات مجففة.",
    inside: [
      { item: "Sparkling white grape drink (non-alcoholic)" },
      { item: "Excellence 70% cocoa", brand: "Lindt" },
      { item: "Pretzels, glass jar with bamboo lid" },
      { item: "Dried orange slices and pine" },
    ],
    categories: ["hampers", "festive-hampers", "gourmet-hampers"],
    collections: ["festive", "client-appreciation", "alcohol-free", "gourmet"],
    occasions: XMAS,
    suitableFor: ["client_appreciation", "team_gifting"],
    dietary: ["alcohol_free"],
    bestSeller: true,
    tiers: [{ minQty: 25, price: 245 }],
    minCorporateQty: 10,
  },
  {
    slug: "festive-rouge-box",
    name: "Festive Rouge Box",
    nameAr: "صندوق روج الاحتفالي",
    images: ["hamper2.jpeg"],
    price: 295,
    priceIsPlaceholder: true,
    short: "Embossed rouge box with a scented candle, savoury snacks and Swiss chocolate.",
    shortAr: "صندوق أحمر بنقشة بارزة مع شمعة معطّرة ووجبات خفيفة وشوكولاتة سويسرية.",
    inside: [
      { item: "Sparkling white grape drink (non-alcoholic)", brand: "Galaxy" },
      { item: "Scented candle, “Christmas Magic”", brand: "ORA Home" },
      { item: "Coated peanuts", brand: "CHO" },
      { item: "BBQ potato crisps", brand: "McSnacker" },
      { item: "Swiss chocolate bar", brand: "Toblerone" },
    ],
    categories: ["hampers", "festive-hampers"],
    collections: ["festive", "employee-welcome", "alcohol-free"],
    occasions: XMAS,
    suitableFor: ["team_gifting", "festive"],
    dietary: ["alcohol_free"],
  },
  {
    slug: "winter-white-basket",
    name: "Winter White Basket",
    nameAr: "سلة الشتاء البيضاء",
    images: ["hamper3.jpeg"],
    price: 325,
    priceIsPlaceholder: true,
    short: "A soft rope basket with leather handles, woven gift box and frosted pine.",
    shortAr: "سلة حبلية ناعمة بمقابض جلدية وصندوق هدايا منسوج وصنوبر مثلج.",
    inside: [
      { item: "Rope basket with leather handles (reusable)" },
      { item: "Sparkling drink (confirm non-alcoholic)" },
      { item: "Hazelnut pralines", brand: "Ferrero Rocher" },
      { item: "Woven gift box with satin ribbon" },
      { item: "Frosted mini tree décor" },
    ],
    categories: ["hampers", "festive-hampers"],
    collections: ["festive", "employee-welcome", "sustainable"],
    occasions: XMAS,
    suitableFor: ["home", "employee_welcome"],
  },
  {
    slug: "noir-gold-festive-box",
    name: "Noir & Gold Festive Box",
    nameAr: "صندوق نوار والذهب",
    images: ["hamper4.jpeg"],
    price: 275,
    priceIsPlaceholder: true,
    short: "Matte black box with a gold satin bow — breakfast treats and festive classics.",
    shortAr: "صندوق أسود مطفي مع فيونكة ذهبية — أطايب الإفطار وكلاسيكيات الموسم.",
    inside: [
      { item: "Sparkling white grape drink (non-alcoholic)", brand: "Galaxy" },
      { item: "Rich plum cake, gift tin" },
      { item: "Swiss chocolate bar", brand: "Toblerone" },
      { item: "Gourmet Morning Berries", brand: "Fostaa" },
      { item: "Fruit spread", brand: "St Dalfour" },
      { item: "Almonds, glass jar" },
    ],
    categories: ["hampers", "festive-hampers", "gourmet-hampers"],
    collections: ["festive", "gourmet", "client-appreciation"],
    occasions: XMAS,
    suitableFor: ["client_appreciation", "family"],
  },
  {
    slug: "acrylic-noir-gift-box",
    name: "Acrylic Noir Gift Box",
    nameAr: "صندوق الأكريليك نوار",
    images: ["hamper5.jpeg"],
    price: 395,
    priceIsPlaceholder: true,
    short: "A clear acrylic box over black and gold, tied in satin with a filigree star.",
    shortAr: "صندوق أكريليك شفاف فوق الأسود والذهبي، مربوط بالساتان مع نجمة مخرّمة.",
    inside: [{ item: "Curated contents — confirm final list with the gifting team" }],
    categories: ["hampers", "executive-hampers"],
    collections: ["executive-vip", "festive"],
    occasions: XMAS,
    suitableFor: ["vip", "executive"],
  },
  {
    slug: "wicker-treat-basket",
    name: "Wicker Treat Basket",
    nameAr: "سلة الخيزران للحلويات",
    images: ["hamper13.jpeg"],
    price: 240,
    priceIsPlaceholder: true,
    short: "A charming lidded wicker basket filled with festive bakes and nuts.",
    shortAr: "سلة خيزران أنيقة بغطاء مليئة بمخبوزات الموسم والمكسرات.",
    inside: [{ item: "Festive bakes and nuts — confirm final list" }, { item: "Reusable wicker basket" }],
    categories: ["hampers", "festive-hampers"],
    collections: ["festive", "employee-welcome", "sustainable"],
    occasions: XMAS,
    suitableFor: ["team_gifting", "family"],
  },
  {
    slug: "supreme-gourmet-collection",
    name: "Supreme Gourmet Collection",
    nameAr: "مجموعة الذوّاقة الفاخرة",
    images: ["hamper1.jpeg"],
    price: 350, // from the supplied product image
    priceIsPlaceholder: false,
    short: "A grand wicker basket of coffee, tea, snacks and a festive wreath.",
    shortAr: "سلة خيزران كبيرة بالقهوة والشاي والوجبات الخفيفة وإكليل احتفالي.",
    inside: [
      { item: "Instant coffee, Rich Aroma", brand: "Davidoff" },
      { item: "Rich plum cake, gift tin" },
      { item: "Tea selection" },
      { item: "Savoury snacks and berries" },
      { item: "Sparkling drink (confirm non-alcoholic)" },
      { item: "Festive twig wreath" },
    ],
    categories: ["hampers", "gourmet-hampers", "festive-hampers"],
    collections: ["gourmet", "festive", "client-appreciation"],
    occasions: XMAS,
    suitableFor: ["client_appreciation", "office_sharing"],
  },
  {
    slug: "noir-executive-box",
    name: "Noir Executive Box",
    nameAr: "الصندوق التنفيذي نوار",
    images: ["hamper7.jpeg"],
    price: 450,
    priceIsPlaceholder: true,
    short: "A magnetic black keepsake box: espresso, a travel mug, candle and nuts.",
    shortAr: "صندوق أسود مغناطيسي: إسبريسو وكوب سفر وشمعة ومكسرات.",
    inside: [
      { item: "Espresso", brand: "Davidoff" },
      { item: "Travel mug", brand: "SMEG" },
      { item: "Scented candle" },
      { item: "Premium mixed nuts" },
      { item: "Dark chocolate", brand: "Toblerone" },
    ],
    categories: ["hampers", "executive-hampers"],
    collections: ["executive-vip", "client-appreciation"],
    occasions: ["corporate-events", "thank-you"],
    suitableFor: ["vip", "executive", "client_appreciation"],
  },
];

/** Monarch-branded crop instructions & manual review flags for supplied photos. */
export const HAMPER_IMAGE_NOTES: Record<string, { crop?: { left: number; top: number; width: number; height: number }; status?: "needs_review"; reason: string }> = {
  "hamper1.jpeg": { crop: { left: 480, top: 0, width: 1120, height: 900 }, reason: "Cropped to remove the price/text overlay (bottom-left) — automated check had flagged a text overlay" },
  "hamper11.jpeg": { crop: { left: 0, top: 250, width: 843, height: 804 }, reason: "Cropped to remove a 'MONÀRA BOUTIQUE' logo overlay at the top" },
  "hamper7.jpeg": { status: "needs_review", reason: "Box lid shows 'MONÀRA BOUTIQUE' branding — cannot be cropped cleanly. Confirm this is your packaging or replace the photo." },
};

export interface CakeSeed {
  slug: string;
  name: string;
  nameAr: string;
  image: string; // key in assets/seed/cakes
  price: number;
  short: string;
  shortAr: string;
  categories: string[];
  occasions: string[];
  variants?: { name: string; nameAr: string; price: number; options: Record<string, string> }[];
  bestSeller?: boolean;
  newArrival?: boolean;
}

export const CAKES: CakeSeed[] = [
  {
    slug: "pistachio-raspberry-entremet",
    name: "Pistachio & Raspberry Entremet",
    nameAr: "أنتريميه الفستق والتوت",
    image: "2767f8d3",
    price: 45,
    short: "An individual chocolate entremet with pistachio cream and raspberry.",
    shortAr: "أنتريميه فردي بالشوكولاتة مع كريمة الفستق والتوت.",
    categories: ["cakes", "mini-cakes", "signature-cakes"],
    occasions: ["birthday", "thank-you", "corporate-events"],
    variants: [
      { name: "Single", nameAr: "قطعة واحدة", price: 45, options: { size: "single" } },
      { name: "Box of 4", nameAr: "علبة من 4", price: 165, options: { size: "box_4" } },
      { name: "Box of 12", nameAr: "علبة من 12", price: 470, options: { size: "box_12" } },
    ],
    bestSeller: true,
  },
  {
    slug: "hazelnut-glaze-mini-cake",
    name: "Hazelnut Mirror-Glaze Cake",
    nameAr: "كيك البندق باللمعة المرآتية",
    image: "a4f3c6c2",
    price: 120,
    short: "Dark chocolate mirror glaze with a stripe of roasted hazelnuts. Serves 4–6.",
    shortAr: "لمعة شوكولاتة داكنة مع شريط من البندق المحمّص. يكفي 4–6 أشخاص.",
    categories: ["cakes", "mini-cakes", "celebration-cakes"],
    occasions: ["birthday", "anniversary", "congratulations"],
    bestSeller: true,
  },
  {
    slug: "polka-bow-mini-cake",
    name: "Polka Bow Mini Cake",
    nameAr: "كيك صغير بفيونكة منقّطة",
    image: "c2f823f9",
    price: 135,
    short: "A petite fondant cake with hand-shaped sugar ribbon. Colours can be customised.",
    shortAr: "كيك صغير بالفوندان مع شريط سكري مشكّل يدويًا. يمكن تخصيص الألوان.",
    categories: ["cakes", "mini-cakes", "celebration-cakes"],
    occasions: ["birthday", "new-baby", "congratulations"],
    newArrival: true,
  },
  {
    slug: "pistachio-calla-petits-gateaux",
    name: "Pistachio Calla Petits Gâteaux",
    nameAr: "حلويات الفستق الصغيرة بزهرة الكالا",
    image: "77ed1f9d",
    price: 140,
    short: "A box of four pistachio petits gâteaux with sugar calla lilies.",
    shortAr: "علبة من أربع قطع حلوى بالفستق مزيّنة بزهور كالا سكرية.",
    categories: ["cakes", "mini-cakes"],
    occasions: ["thank-you", "eid", "corporate-events"],
  },
  {
    slug: "gianduja-celebration-mini",
    name: "Gianduja Celebration Mini",
    nameAr: "كيك جيانديوجا الاحتفالي الصغير",
    image: "e22d284d",
    price: 95,
    short: "Gianduja mousse and hazelnut praline, finished with a personalised chocolate plaque.",
    shortAr: "موس الجيانديوجا مع برالين البندق ولوح شوكولاتة مخصّص.",
    categories: ["cakes", "mini-cakes", "celebration-cakes"],
    occasions: ["birthday", "anniversary"],
    newArrival: true,
  },
  {
    slug: "vanilla-panna-cotta-entremet",
    name: "Vanilla Panna Cotta Slice",
    nameAr: "شريحة بانا كوتا بالفانيليا",
    image: "3026da66",
    price: 38,
    short: "A light vanilla panna cotta slice with seasonal fruit — elegant for events.",
    shortAr: "شريحة خفيفة من بانا كوتا الفانيليا مع فاكهة الموسم — أنيقة للفعاليات.",
    categories: ["cakes", "mini-cakes"],
    occasions: ["corporate-events", "thank-you"],
  },
];

export const CAKE_FLAVOURS = [
  ["vanilla-bean", "Vanilla bean", "فانيليا", 14000],
  ["belgian-chocolate", "Belgian chocolate", "شوكولاتة بلجيكية", 15000],
  ["red-velvet", "Red velvet", "ريد فيلفت", 16000],
  ["pistachio-rose", "Pistachio & rose", "فستق وورد", 19000],
  ["lotus", "Lotus Biscoff", "لوتس", 17000],
  ["salted-caramel", "Salted caramel", "كراميل مملّح", 16500],
] as const;

export const CAKE_FILLINGS = [
  ["fresh-berries", "Fresh berries", "توت طازج", "filling", 2000],
  ["chocolate-ganache", "Chocolate ganache", "غاناش الشوكولاتة", "filling", 1500],
  ["pistachio-cream", "Pistachio cream", "كريمة الفستق", "filling", 2500],
  ["salted-caramel", "Salted caramel", "كراميل مملّح", "filling", 1500],
  ["buttercream", "Smooth buttercream", "كريمة الزبدة", "finish", 0],
  ["semi-naked", "Semi-naked", "نصف مكشوف", "finish", 0],
  ["fondant", "Fondant", "فوندان", "finish", 4000],
  ["ganache-drip", "Ganache drip", "تقطير الغاناش", "finish", 2500],
] as const;

export const CAKE_SIZES = [
  ["0-5kg", "0.5 kg", 0.5, "4–6", 48],
  ["1kg", "1 kg", 1, "8–10", 48],
  ["1-5kg", "1.5 kg", 1.5, "12–15", 48],
  ["2kg", "2 kg", 2, "18–20", 72],
  ["3kg", "3 kg+", 3, "25–30", 72],
] as const;

export const CAKE_ADDONS = [
  ["edible-logo", "Edible print / logo", "طباعة صالحة للأكل / شعار", 3500, 0.05],
  ["fresh-flowers", "Fresh flower décor", "زينة زهور طبيعية", 6000, 0.1],
  ["gold-leaf", "Gold leaf", "ورق ذهب صالح للأكل", 4500, 0.1],
  ["topper", "Personalised topper", "توبر مخصّص", 2500, 0.05],
  ["sugar-flowers", "Hand-made sugar flowers", "زهور سكرية يدوية", 9000, 0.25],
  ["macaron-crown", "Macaron crown", "تاج ماكرون", 5500, 0.15],
] as const;
