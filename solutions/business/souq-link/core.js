/* Souq Link shared logic: shop types, prices with options, and WhatsApp order messages. */
(function () {
  'use strict';
  const S = (window.S = {});
  const t = B.t;
  S.TYPES = [
    ['food', '🍔', 'Restaurant or café', 'food'], ['kitchen', '🍲', 'Home kitchen', 'food'], ['sweets', '🧁', 'Cakes and sweets', 'food'], ['coffee', '☕', 'Coffee truck', 'food'],
    ['fashion', '👗', 'Clothes and abayas', 'shop'], ['beauty', '💄', 'Beauty and perfume', 'shop'], ['flowers', '💐', 'Flowers and gifts', 'shop'], ['grocery', '🛒', 'Grocery', 'shop'],
    ['crafts', '🧶', 'Handmade', 'shop'], ['other', '🛍️', 'Other shop', 'shop'],
  ];
  S.typeOf = (k) => S.TYPES.find((x) => x[0] === k) || S.TYPES[S.TYPES.length - 1];
  const I = (name, price, cat, opts) => ({ name, price: price * 100, cat, opts: opts || [] });
  const size = { name: 'Size', req: true, ch: [{ n: 'Regular', d: 0 }, { n: 'Large', d: 500 }] };
  S.STARTER = {
    food: { cats: ['Mains', 'Sides', 'Drinks'], items: [I('Chicken shawarma plate', 28, 'Mains'), I('Beef burger', 35, 'Mains', [{ name: 'Extras', multi: true, ch: [{ n: 'Cheese', d: 300 }, { n: 'Egg', d: 300 }] }]), I('Fries', 12, 'Sides'), I('Fresh lemon mint', 15, 'Drinks', [size])] },
    kitchen: { cats: ['Dishes', 'Trays'], items: [I('Chicken machboos', 45, 'Dishes'), I('Harees', 35, 'Dishes'), I('Party tray (10 people)', 280, 'Trays')] },
    sweets: { cats: ['Cakes', 'Boxes'], items: [I('Chocolate cake', 120, 'Cakes', [{ name: 'Size', req: true, ch: [{ n: '1 kg', d: 0 }, { n: '2 kg', d: 9000 }] }]), I('Luqaimat box', 35, 'Boxes'), I('Mixed cupcakes (6)', 60, 'Boxes')] },
    coffee: { cats: ['Coffee', 'Cold drinks'], items: [I('Spanish latte', 18, 'Coffee', [size]), I('Karak', 6, 'Coffee'), I('Iced americano', 16, 'Cold drinks', [size])] },
    fashion: { cats: ['Abayas', 'Scarves'], items: [I('Black classic abaya', 350, 'Abayas', [{ name: 'Size', req: true, ch: [{ n: '52', d: 0 }, { n: '54', d: 0 }, { n: '56', d: 0 }, { n: '58', d: 0 }] }]), I('Silk scarf', 90, 'Scarves')] },
    beauty: { cats: ['Perfume', 'Care'], items: [I('Oud perfume 50 ml', 220, 'Perfume'), I('Body mist', 75, 'Perfume'), I('Hair oil', 60, 'Care')] },
    flowers: { cats: ['Bouquets', 'Gifts'], items: [I('Red roses bouquet', 180, 'Bouquets'), I('Mixed flower box', 220, 'Bouquets'), I('Chocolate gift box', 120, 'Gifts')] },
    grocery: { cats: ['Fruit', 'Dairy'], items: [I('Bananas (1 kg)', 8, 'Fruit'), I('Fresh milk (2 L)', 12, 'Dairy')] },
    crafts: { cats: ['Handmade'], items: [I('Handmade candle', 45, 'Handmade'), I('Crochet bag', 120, 'Handmade')] },
    other: { cats: ['Products'], items: [I('First product', 50, 'Products')] },
  };
  S.unit = (it, picks) => it.price + (it.opts || []).reduce((s, o, oi) => s + (picks[oi] || []).reduce((a, ci) => a + ((o.ch[ci] || {}).d || 0), 0), 0);
  S.pickNames = (it, picks) => (it.opts || []).flatMap((o, oi) => (picks[oi] || []).map((ci) => (o.ch[ci] || {}).n).filter(Boolean));
  S.shopUrl = (slug) => location.origin + '/s/' + slug;
  S.HOW = { pickup: 'Pickup', delivery: 'Delivery', dinein: 'Dine in' };

  const money = (c, p) => B.money(c, p.currency);
  const lines = (p, o) => o.lines.map((l) => '• ' + l.qty + ' × ' + l.name + (l.picks && l.picks.length ? ' (' + l.picks.join(', ') + ')' : '') + ' — ' + money(l.unit * l.qty, p) + (l.note ? '\n   ' + t('Note: {0}', l.note) : '')).join('\n');
  S.msg = {
    order: (p, o) => t('Hello {0}, new order {1}:', p.name, o.ref) + '\n' + lines(p, o) + '\n' + (o.fee ? t('Delivery: {0}', money(o.fee, p)) + '\n' : '') + '*' + t('Total: {0}', money(o.total, p)) + '*\n' +
      (o.how === 'delivery' ? '🛵 ' + t('Deliver to: {0}', o.address) : o.how === 'dinein' ? '🍽 ' + t('Table {0}', o.table || '-') : '🛍 ' + t('I will pick it up')) + '\n' + t('Name: {0}', o.name) + (o.note ? '\n' + t('Note: {0}', o.note) : ''),
    accept: (p, o, mins) => t('Hi {0}, we got your order {1} ✅', o.name.split(' ')[0], o.ref) + '\n' + lines(p, o) + '\n*' + t('Total: {0}', money(o.total, p)) + '*' + (mins ? '\n' + (o.how === 'delivery' ? t('It will reach you in about {0} minutes.', mins) : t('It will be ready in about {0} minutes.', mins)) : '') + (p.payLink ? '\n' + t('You can pay here: {0}', p.payLink) : '') + '\n' + t('Thank you!'),
    ready: (p, o) => (o.how === 'delivery' ? t('Hi {0}, your order {1} is on its way 🛵', o.name.split(' ')[0], o.ref) : o.how === 'dinein' ? t('Hi {0}, your order {1} is coming to your table.', o.name.split(' ')[0], o.ref) : t('Hi {0}, your order {1} is ready to collect 🛍', o.name.split(' ')[0], o.ref) + (p.address ? '\n📍 ' + p.address : '') + (p.maps ? '\n' + p.maps : '')),
    cancel: (p, o) => t('Hi {0}, sorry, we cannot take your order {1} right now.', o.name.split(' ')[0], o.ref) + '\n' + t('Reply here if you want something else.'),
  };

  B.words(`
Restaurant or café|مطعم أو مقهى|Restaurant ou café
Home kitchen|مطبخ منزلي|Cuisine maison
Cakes and sweets|كيك وحلويات|Gâteaux et douceurs
Coffee truck|عربة قهوة|Food truck café
Clothes and abayas|ملابس وعبايات|Vêtements et abayas
Beauty and perfume|تجميل وعطور|Beauté et parfums
Flowers and gifts|ورود وهدايا|Fleurs et cadeaux
Grocery|بقالة|Épicerie
Handmade|أعمال يدوية|Fait main
Other shop|متجر آخر|Autre boutique
Mains|الأطباق الرئيسية|Plats
Sides|أطباق جانبية|Accompagnements
Drinks|مشروبات|Boissons
Dishes|أطباق|Plats
Trays|صواني|Plateaux
Cakes|كيك|Gâteaux
Boxes|علب|Boîtes
Coffee|قهوة|Café
Cold drinks|مشروبات باردة|Boissons fraîches
Abayas|عبايات|Abayas
Scarves|شيلات|Foulards
Perfume|عطور|Parfums
Care|عناية|Soins
Bouquets|باقات|Bouquets
Gifts|هدايا|Cadeaux
Fruit|فواكه|Fruits
Dairy|ألبان|Produits laitiers
Products|منتجات|Produits
Size|الحجم|Taille
Regular|عادي|Normal
Large|كبير|Grand
Extras|إضافات|Suppléments
Cheese|جبن|Fromage
Egg|بيض|Œuf
Chicken shawarma plate|صحن شاورما دجاج|Assiette shawarma poulet
Beef burger|برجر لحم|Burger de bœuf
Fries|بطاطس مقلية|Frites
Fresh lemon mint|ليمون بالنعناع|Citron menthe frais
Chicken machboos|مچبوس دجاج|Machboos au poulet
Harees|هريس|Harees
Party tray (10 people)|صينية مناسبات (10 أشخاص)|Plateau de fête (10 personnes)
Chocolate cake|كيكة شوكولاتة|Gâteau au chocolat
Luqaimat box|علبة لقيمات|Boîte de luqaimat
Mixed cupcakes (6)|كب كيك مشكل (6)|Cupcakes assortis (6)
Spanish latte|سبانش لاتيه|Spanish latte
Karak|كرك|Karak
Iced americano|أمريكانو بارد|Americano glacé
Black classic abaya|عباية سوداء كلاسيك|Abaya noire classique
Silk scarf|شيلة حرير|Foulard en soie
Oud perfume 50 ml|عطر عود 50 مل|Parfum oud 50 ml
Body mist|معطر جسم|Brume corporelle
Hair oil|زيت شعر|Huile capillaire
Red roses bouquet|باقة ورد أحمر|Bouquet de roses rouges
Mixed flower box|بوكس ورد مشكل|Boîte de fleurs
Chocolate gift box|علبة شوكولاتة هدية|Coffret de chocolats
Bananas (1 kg)|موز (1 كغ)|Bananes (1 kg)
Fresh milk (2 L)|حليب طازج (2 لتر)|Lait frais (2 L)
Handmade candle|شمعة يدوية|Bougie artisanale
Crochet bag|حقيبة كروشيه|Sac au crochet
First product|أول منتج|Premier produit
Pickup|استلام|À emporter
Delivery|توصيل|Livraison
Dine in|في المطعم|Sur place
Hello {0}, new order {1}:|مرحباً {0}، طلب جديد {1}:|Bonjour {0}, nouvelle commande {1} :
Delivery: {0}|التوصيل: {0}|Livraison : {0}
Total: {0}|المجموع: {0}|Total : {0}
Deliver to: {0}|التوصيل إلى: {0}|Livrer à : {0}
Table {0}|طاولة {0}|Table {0}
I will pick it up|سأستلمه بنفسي|Je viens le chercher
Name: {0}|الاسم: {0}|Nom : {0}
Note: {0}|ملاحظة: {0}|Note : {0}
Hi {0}, we got your order {1} ✅|أهلاً {0}، استلمنا طلبك {1} ✅|Bonjour {0}, nous avons bien reçu votre commande {1} ✅
It will reach you in about {0} minutes.|سيصلك خلال {0} دقيقة تقريباً.|Elle arrivera dans environ {0} minutes.
It will be ready in about {0} minutes.|سيكون جاهزاً خلال {0} دقيقة تقريباً.|Elle sera prête dans environ {0} minutes.
You can pay here: {0}|يمكنك الدفع من هنا: {0}|Vous pouvez payer ici : {0}
Thank you!|شكراً لك!|Merci !
Hi {0}, your order {1} is on its way 🛵|أهلاً {0}، طلبك {1} في الطريق إليك 🛵|Bonjour {0}, votre commande {1} est en route 🛵
Hi {0}, your order {1} is coming to your table.|أهلاً {0}، طلبك {1} في طريقه إلى طاولتك.|Bonjour {0}, votre commande {1} arrive à votre table.
Hi {0}, your order {1} is ready to collect 🛍|أهلاً {0}، طلبك {1} جاهز للاستلام 🛍|Bonjour {0}, votre commande {1} est prête 🛍
Hi {0}, sorry, we cannot take your order {1} right now.|أهلاً {0}، نعتذر، لا يمكننا تنفيذ طلبك {1} حالياً.|Bonjour {0}, désolé, nous ne pouvons pas prendre votre commande {1} pour le moment.
Reply here if you want something else.|ردّ هنا إذا أردت شيئاً آخر.|Répondez ici si vous souhaitez autre chose.
`);
})();
