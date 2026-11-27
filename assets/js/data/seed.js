// CONTENU DE DÉMONSTRATION — entièrement fictif, marqué demo:true et affiché avec l'étiquette « Démo ».
// Aucun nom, prix, avis ou chiffre de ce fichier ne correspond à une entreprise réelle.
// Remplacement : vider ce fichier (ou SEED_ENABLED=false dans config.js) une fois les vraies données saisies.
const T = (fr, en, ar) => ({ fr, en, ar });
const D = 86400000;
const now = Date.now();

export const DEMO_PASSWORD = 'demo1234';

export const USERS = [
  { id: 'u_admin', role: 'admin', name: 'Administration ASAS', email: 'admin@demo.asas', phone: null },
  { id: 'u_sara', role: 'client', name: 'Sara B.', email: 'client@demo.asas', phone: '0550000000' },
  { id: 'u_bet', role: 'business', name: 'Karim M.', email: 'pro@demo.asas', phone: null, businessId: 'b_qawaid' },
  { id: 'u_pending', role: 'business', name: 'Nadia R.', email: 'attente@demo.asas', phone: null, businessId: 'b_renovexpress' },
];

const biz = (id, o) => ({ id, status: 'approved', demo: true, reviews: [], collabCount: null, phone: null, email: null, other: null, address: null, portfolio: [], documents: [], history: [{ at: now - 60 * D, status: 'approved', by: 'demo' }], createdAt: now - 90 * D, ...o });

export const BUSINESSES = [
  biz('b_mimar', { name: 'Atelier Mimar', activity: 'architecte', domains: ['construction', 'renovation', 'decoration'], prestations: ['architecture', 'permis', 'suivi'], wilaya: '16', zone: 'hydra', experience: 12,
    description: T("Atelier d'architecture : maisons individuelles, extensions et réhabilitations. Conception, dossier de permis et suivi.", 'Architecture studio: individual houses, extensions and refurbishments. Design, permit file and supervision.', 'مكتب هندسة معمارية: منازل فردية، توسعات وإعادة تأهيل. تصميم وملف رخصة ومتابعة.'),
    services: [T('Conception de maisons', 'House design', 'تصميم المنازل'), T('Dossier de permis de construire', 'Building permit file', 'ملف رخصة البناء'), T('Suivi de chantier', 'Site supervision', 'متابعة الورشة')], specialties: [T('Maisons R+1 / R+2', 'Two- and three-storey houses', 'منازل بطابقين أو ثلاثة'), T('Patios contemporains', 'Contemporary patios', 'أفنية معاصرة')], portfolio: ['hero', 'style-modern'] }),
  biz('b_qawaid', { ownerId: 'u_bet', name: "Qawaïd Études", activity: 'bet', domains: ['construction', 'renovation'], prestations: ['architecture', 'structure', 'permis', 'suivi', 'gros_oeuvre'], wilaya: '16', zone: 'kouba', experience: 15, email: 'pro@demo.asas',
    description: T("Bureau d'études pluridisciplinaire : architecture, génie civil et réalisation clé en main.", 'Multidisciplinary engineering firm: architecture, civil engineering and turnkey delivery.', 'مكتب دراسات متعدد التخصصات: هندسة معمارية، هندسة مدنية وإنجاز مفتاح في اليد.'),
    services: [T('Études architecturales et structure', 'Architectural and structural studies', 'دراسات معمارية وهيكلية'), T('Réalisation gros œuvre', 'Structural works delivery', 'إنجاز الأشغال الكبرى'), T('Suivi et coordination', 'Supervision and coordination', 'متابعة وتنسيق')], specialties: [T('Calcul parasismique', 'Seismic design', 'الحساب المضاد للزلازل')], portfolio: ['svc-construction'] }),
  biz('b_benali', { name: 'S. Benali, ingénieur génie civil', activity: 'ingenieur', domains: ['construction'], prestations: ['structure', 'suivi'], wilaya: '09', zone: 'blida', experience: 9,
    description: T('Ingénieur en génie civil : notes de calcul, plans de ferraillage, contrôle avant coulage.', 'Civil engineer: calculations, rebar drawings, pre-pour inspection.', 'مهندس مدني: مذكرات الحساب، مخططات التسليح، المراقبة قبل الصب.'),
    services: [T('Étude de structure', 'Structural study', 'دراسة الهيكل'), T('Contrôle du ferraillage', 'Rebar inspection', 'مراقبة التسليح')], specialties: [] }),
  biz('b_ardh', { name: 'Laboratoire Ardh', activity: 'geotechnique', domains: ['construction'], prestations: ['etude_sol'], wilaya: '16', zone: 'baba-hassen', experience: 7,
    description: T('Études géotechniques et essais de sol pour maisons et petits immeubles.', 'Geotechnical studies and soil tests for houses and small buildings.', 'دراسات جيوتقنية وتجارب تربة للمنازل والعمارات الصغيرة.'),
    services: [T('Étude de sol', 'Soil study', 'دراسة التربة'), T('Essais en laboratoire', 'Laboratory testing', 'تجارب مخبرية')], specialties: [] }),
  biz('b_bina', { name: 'Bina Bâtiment', activity: 'entreprise', domains: ['construction', 'renovation'], prestations: ['gros_oeuvre', 'second_oeuvre', 'etancheite'], wilaya: '16', zone: 'bab-ezzouar', experience: 18,
    description: T('Entreprise générale de bâtiment : gros œuvre, second œuvre et étanchéité.', 'General building contractor: structure, fit-out and waterproofing.', 'مؤسسة بناء عامة: أشغال كبرى، تشطيبات وعزل مائي.'),
    services: [T('Gros œuvre', 'Structural works', 'الأشغال الكبرى'), T('Second œuvre', 'Fit-out', 'التشطيبات')], specialties: [T('Villas R+2', 'Three-storey villas', 'فيلات بثلاثة طوابق')], portfolio: ['svc-construction', 'svc-promotion'] }),
  biz('b_rachid', { name: 'Entreprise Hadj Rachid', activity: 'entrepreneur', domains: ['construction'], prestations: ['gros_oeuvre'], wilaya: '42', zone: 'kolea', experience: 22,
    description: T('Entrepreneur en gros œuvre : fondations, structure, maçonnerie.', 'Structural contractor: foundations, frame, masonry.', 'مقاول أشغال كبرى: أساسات، هيكل، بناء.'),
    services: [T('Fondations et structure', 'Foundations and frame', 'الأساسات والهيكل'), T('Maçonnerie', 'Masonry', 'البناء')], specialties: [] }),
  biz('b_ayn', { name: 'Plomberie Ayn', activity: 'artisan', trade: 'plombier', domains: ['construction', 'renovation'], prestations: ['plomberie'], wilaya: '16', zone: 'el-harrach', experience: 11,
    description: T('Plombier : installation sanitaire, réseaux eau chaude et froide, recherche de fuites.', 'Plumber: sanitary installation, hot and cold networks, leak detection.', 'سبّاك: تركيب صحي، شبكات الماء الساخن والبارد، كشف التسربات.'),
    services: [T('Installation sanitaire', 'Sanitary installation', 'التركيب الصحي'), T('Rénovation salle de bain', 'Bathroom renovation', 'تجديد الحمام')], specialties: [] }),
  biz('b_nour', { name: 'Électricité Nour', activity: 'artisan', trade: 'electricien', domains: ['construction', 'renovation'], prestations: ['electricite'], wilaya: '35', zone: 'boumerdes', experience: 8,
    description: T('Électricien bâtiment : installation neuve, mise en conformité, éclairage.', 'Building electrician: new installations, upgrades, lighting.', 'كهربائي مباني: تركيبات جديدة، مطابقة، إنارة.'),
    services: [T('Installation électrique', 'Electrical installation', 'التركيب الكهربائي'), T('Éclairage', 'Lighting', 'الإنارة')], specialties: [] }),
  biz('b_zellige', { name: 'Atelier Zellige & Carreaux', activity: 'artisan', trade: 'carreleur', domains: ['renovation', 'decoration'], prestations: ['carrelage'], wilaya: '31', zone: 'bir-el-djir', experience: 14,
    description: T('Pose de carrelage, faïence et zellige traditionnel.', 'Tiling, wall tiles and traditional zellige.', 'تركيب البلاط والقيشاني والزليج التقليدي.'),
    services: [T('Pose de carrelage', 'Tiling', 'تركيب البلاط'), T('Zellige', 'Zellige', 'الزليج')], specialties: [T('Mosaïque', 'Mosaic', 'الفسيفساء')], portfolio: ['style-mediterranean'] }),
  biz('b_arz', { name: 'Menuiserie Arz', activity: 'artisan', trade: 'menuisier', domains: ['construction', 'renovation', 'decoration'], prestations: ['menuiserie'], wilaya: '09', zone: 'boufarik', experience: 16,
    description: T('Menuiserie bois et aluminium : portes, fenêtres, placards, cuisines sur mesure.', 'Wood and aluminium joinery: doors, windows, wardrobes, custom kitchens.', 'نجارة الخشب والألمنيوم: أبواب، نوافذ، خزائن، مطابخ حسب الطلب.'),
    services: [T('Portes et fenêtres', 'Doors and windows', 'الأبواب والنوافذ'), T('Cuisines sur mesure', 'Custom kitchens', 'مطابخ حسب الطلب')], specialties: [] }),
  biz('b_lawn', { name: 'Lawn Peinture & Enduits', activity: 'artisan', trade: 'peintre', domains: ['renovation', 'decoration'], prestations: ['peinture'], wilaya: '16', zone: 'cheraga', experience: 6,
    description: T('Peinture intérieure, enduits décoratifs, tadelakt et béton ciré.', 'Interior painting, decorative plaster, tadelakt and polished concrete.', 'دهن داخلي، طلاءات زخرفية، تدلاكت وخرسانة مصقولة.'),
    services: [T('Peinture', 'Painting', 'الدهن'), T('Enduits décoratifs', 'Decorative plaster', 'طلاءات زخرفية')], specialties: [] }),
  biz('b_dardeco', { name: 'Studio Dar Déco', activity: 'decorateur', domains: ['decoration', 'renovation'], prestations: ['decoration'], wilaya: '16', zone: 'el-biar', experience: 10,
    description: T("Architecture d'intérieur résidentielle et commerciale : cafés, boutiques, appartements.", 'Residential and commercial interior design: cafés, shops, apartments.', 'تصميم داخلي سكني وتجاري: مقاهي، محلات، شقق.'),
    services: [T('Conception d\'intérieur', 'Interior design', 'التصميم الداخلي'), T('Planches d\'ambiance', 'Mood boards', 'لوحات الإلهام'), T('Suivi d\'aménagement', 'Fit-out supervision', 'متابعة التهيئة')], specialties: [T('Cafés et restaurants', 'Cafés and restaurants', 'المقاهي والمطاعم')], portfolio: ['style-natural', 'style-luxury', 'style-artdeco'] }),
  // Magasins
  biz('b_binaa', { name: 'Matériaux El Binaa', activity: 'magasin', domains: ['construction', 'renovation'], prestations: ['materiaux'], wilaya: '16', zone: 'baraki', experience: 20,
    description: T('Matériaux de gros œuvre : ciment, acier, briques, agrégats, plâtre.', 'Structural materials: cement, steel, bricks, aggregates, plaster.', 'مواد البناء: إسمنت، حديد، آجر، حصى، جبس.'), services: [T('Livraison sur chantier', 'Site delivery', 'التوصيل إلى الورشة')], specialties: [] }),
  biz('b_nakhla', { name: 'Céramique Nakhla', activity: 'magasin', domains: ['renovation', 'decoration'], prestations: ['materiaux'], wilaya: '31', zone: 'es-senia', experience: 9,
    description: T('Carrelage, faïence et sanitaires.', 'Tiles, wall tiles and sanitary ware.', 'بلاط، قيشاني وأدوات صحية.'), services: [T('Showroom', 'Showroom', 'صالة عرض')], specialties: [] }),
  biz('b_lumen', { name: 'Maison Lumen', activity: 'magasin', domains: ['decoration'], prestations: ['materiaux'], wilaya: '16', zone: 'hydra', experience: 5,
    description: T('Luminaires, miroirs et objets de décoration.', 'Lighting, mirrors and decorative objects.', 'إنارة، مرايا وقطع ديكور.'), services: [T('Conseil en éclairage', 'Lighting advice', 'استشارة في الإنارة')], specialties: [] }),
  biz('b_atlasmob', { name: 'Atlas Mobilier', activity: 'magasin', domains: ['decoration'], prestations: ['materiaux'], wilaya: '09', zone: 'ouled-yaich', experience: 13,
    description: T('Mobilier de séjour, tables, chaises et canapés.', 'Living-room furniture, tables, chairs and sofas.', 'أثاث الصالون، طاولات، كراسي وأرائك.'), services: [], specialties: [] }),
  // Promoteurs
  biz('b_tiziri', { name: 'Tiziri Habitat', activity: 'promoteur', domains: ['promotion'], prestations: [], wilaya: '16', zone: 'kouba', experience: 11,
    description: T('Promoteur de résidences familiales à Alger.', 'Developer of family residences in Algiers.', 'مرقّي إقامات عائلية بالجزائر العاصمة.'), services: [], specialties: [] }),
  biz('b_sahel', { name: 'Sahel Résidences', activity: 'promoteur', domains: ['promotion'], prestations: [], wilaya: '16', zone: 'cheraga', experience: 8,
    description: T('Résidences de standing sur le littoral ouest.', 'Upscale residences on the western coast.', 'إقامات راقية على الساحل الغربي.'), services: [], specialties: [] }),
  biz('b_bahia', { name: 'Bahia Immobilier', activity: 'promoteur', domains: ['promotion'], prestations: [], wilaya: '31', zone: 'bir-el-djir', experience: 6,
    description: T('Promotions résidentielles à Oran.', 'Residential developments in Oran.', 'ترقيات سكنية في وهران.'), services: [], specialties: [] }),
  // Candidature en attente (visible uniquement par l'admin et son titulaire)
  biz('b_renovexpress', { ownerId: 'u_pending', name: 'Rénov Express Kouba', activity: 'entreprise', domains: ['renovation'], prestations: ['second_oeuvre', 'peinture', 'carrelage'], wilaya: '16', zone: 'kouba', experience: 4, status: 'pending', email: 'attente@demo.asas',
    history: [{ at: now - 2 * D, status: 'pending', by: 'system' }], createdAt: now - 2 * D,
    description: T('Rénovation d\'appartements clé en main.', 'Turnkey apartment renovation.', 'تجديد الشقق مفتاح في اليد.'), services: [T('Rénovation complète', 'Full renovation', 'تجديد كامل')], specialties: [],
    documents: [{ name: 'registre-commerce-demo.pdf', size: 182000, type: 'application/pdf', data: null }] }),
];

// Produits : prix fictifs. priceStatus : confirmed (confirmé par le vendeur), indicative, request (sur demande).
const prod = (id, store, o) => ({ id, storeId: store, demo: true, updatedAt: now - (o.age || 4) * D, delivery: null, ...o });
export const PRODUCTS = [
  prod('p_ciment', 'b_binaa', { name: T('Ciment CEM II 42.5', 'CEM II 42.5 cement', 'إسمنت CEM II 42.5'), cat: 'gros', sub: 'ciment', unit: 'sac50', price: 1250, priceStatus: 'confirmed', art: 'cement', delivery: false, tags: ['ciment', 'beton', 'gros oeuvre'] }),
  prod('p_acier', 'b_binaa', { name: T('Rond à béton HA12', 'HA12 rebar', 'حديد التسليح HA12'), cat: 'gros', sub: 'acier', unit: 'barre12', price: 1650, priceStatus: 'indicative', art: 'rebar', age: 21, tags: ['acier', 'fer', 'ferraillage'] }),
  prod('p_brique', 'b_binaa', { name: T('Brique creuse 8 trous', '8-hole hollow brick', 'آجر مجوف 8 ثقوب'), cat: 'gros', sub: 'briques', unit: 'piece', price: 38, priceStatus: 'confirmed', art: 'brick', delivery: true, tags: ['brique', 'maconnerie'] }),
  prod('p_sable', 'b_binaa', { name: T('Sable de construction', 'Building sand', 'رمل البناء'), cat: 'gros', sub: 'sable', unit: 'm3', price: null, priceStatus: 'request', art: 'sand', tags: ['sable', 'agregat'] }),
  prod('p_gravier', 'b_binaa', { name: T('Gravier 15/25', '15/25 gravel', 'حصى 15/25'), cat: 'gros', sub: 'gravier', unit: 'm3', price: null, priceStatus: 'request', art: 'gravel', tags: ['gravier', 'agregat'] }),
  prod('p_bpe', 'b_binaa', { name: T('Béton prêt à l\'emploi B25', 'Ready-mix concrete B25', 'خرسانة جاهزة B25'), cat: 'gros', sub: 'beton', unit: 'm3', price: null, priceStatus: 'request', art: 'concrete', tags: ['beton', 'bpe'] }),
  prod('p_platre', 'b_binaa', { name: T('Plâtre de construction', 'Building plaster', 'جبس البناء'), cat: 'gros', sub: 'platre', unit: 'sac50', price: 900, priceStatus: 'indicative', art: 'plaster', age: 40, tags: ['platre', 'enduit'] }),
  prod('p_membrane', 'b_binaa', { name: T('Membrane d\'étanchéité bitumineuse', 'Bitumen waterproofing membrane', 'غشاء عزل بيتوميني'), cat: 'gros', sub: 'etancheite', unit: 'rouleau', price: 6800, priceStatus: 'confirmed', art: 'membrane', tags: ['etancheite', 'terrasse'] }),
  prod('p_isol', 'b_binaa', { name: T('Panneau isolant polystyrène 4 cm', '4 cm polystyrene panel', 'لوح عازل بوليستيرين 4 سم'), cat: 'gros', sub: 'isolation', unit: 'm2', price: 750, priceStatus: 'indicative', art: 'insulation', tags: ['isolation', 'thermique'] }),
  prod('p_pvc', 'b_nakhla', { name: T('Tube PER multicouche Ø16', 'Ø16 multilayer pipe', 'أنبوب متعدد الطبقات Ø16'), cat: 'technique', sub: 'plomberie', unit: 'couronne', price: 9500, priceStatus: 'confirmed', art: 'pipe', tags: ['plomberie', 'tube', 'tuyau'] }),
  prod('p_cable', 'b_binaa', { name: T('Câble électrique 2,5 mm²', '2.5 mm² electric cable', 'كابل كهربائي 2.5 مم²'), cat: 'technique', sub: 'electricite', unit: 'couronne', price: null, priceStatus: 'request', art: 'cable', tags: ['electricite', 'cable', 'fil'] }),
  prod('p_porte', 'b_atlasmob', { name: T('Porte intérieure chêne', 'Oak interior door', 'باب داخلي من البلوط'), cat: 'technique', sub: 'portes', unit: 'piece', price: 38000, priceStatus: 'confirmed', art: 'door', delivery: true, tags: ['porte', 'menuiserie', 'bois'] }),
  prod('p_fenetre', 'b_nakhla', { name: T('Fenêtre aluminium double vitrage', 'Double-glazed aluminium window', 'نافذة ألمنيوم بزجاج مزدوج'), cat: 'technique', sub: 'fenetres', unit: 'piece', price: null, priceStatus: 'request', art: 'window', tags: ['fenetre', 'menuiserie', 'aluminium'] }),
  prod('p_carreau', 'b_nakhla', { name: T('Grès cérame 60×60 sable', '60×60 porcelain tile, sand', 'بلاط خزفي 60×60 رملي'), cat: 'finition', sub: 'carrelage', unit: 'm2', price: 2900, priceStatus: 'confirmed', art: 'tile', style: ['natural', 'modern'], tags: ['carrelage', 'sol', 'faience'] }),
  prod('p_zellige', 'b_nakhla', { name: T('Zellige émaillé terracotta', 'Terracotta glazed zellige', 'زليج مطلي بلون الفخار'), cat: 'finition', sub: 'carrelage', unit: 'm2', price: 7400, priceStatus: 'indicative', art: 'tile', style: ['mediterranean', 'bohemian'], tags: ['zellige', 'carrelage', 'mosaique'] }),
  prod('p_peinture', 'b_binaa', { name: T('Peinture mate lessivable', 'Washable matt paint', 'دهان مطفي قابل للغسل'), cat: 'finition', sub: 'peinture', unit: 'pot15', price: 8200, priceStatus: 'confirmed', art: 'paint', tags: ['peinture', 'mur'] }),
  prod('p_vasque', 'b_nakhla', { name: T('Vasque à poser céramique', 'Ceramic countertop basin', 'حوض خزفي علوي'), cat: 'finition', sub: 'sanitaires', unit: 'piece', price: 14500, priceStatus: 'confirmed', art: 'basin', style: ['modern', 'natural'], tags: ['sanitaire', 'lavabo', 'salle de bain'] }),
  prod('p_robinet', 'b_nakhla', { name: T('Mitigeur lavabo laiton brossé', 'Brushed brass basin mixer', 'خلاط حوض نحاس مصقول'), cat: 'finition', sub: 'sanitaires', unit: 'piece', price: null, priceStatus: 'request', art: 'faucet', style: ['luxury', 'artdeco'], tags: ['robinet', 'mitigeur', 'sanitaire'] }),
  prod('p_cuisine', 'b_atlasmob', { name: T('Cuisine linéaire 3 m', '3 m linear kitchen', 'مطبخ خطي 3 م'), cat: 'finition', sub: 'cuisines', unit: 'ensemble', price: null, priceStatus: 'request', art: 'kitchen', style: ['modern'], tags: ['cuisine', 'meuble'] }),
  prod('p_canape', 'b_atlasmob', { name: T('Canapé arrondi bouclette', 'Curved bouclé sofa', 'أريكة منحنية بوكليه'), cat: 'finition', sub: 'mobilier', unit: 'piece', price: 165000, priceStatus: 'confirmed', art: 'sofa', style: ['natural', 'luxury', 'modern'], tags: ['canape', 'salon', 'mobilier'] }),
  prod('p_table', 'b_atlasmob', { name: T('Table ronde en noyer', 'Round walnut table', 'طاولة مستديرة من الجوز'), cat: 'finition', sub: 'mobilier', unit: 'piece', price: 72000, priceStatus: 'indicative', art: 'table', style: ['rustic', 'natural', 'classic'], tags: ['table', 'salle a manger', 'mobilier'] }),
  prod('p_applique', 'b_lumen', { name: T('Applique murale laiton', 'Brass wall light', 'مصباح جداري نحاسي'), cat: 'finition', sub: 'luminaires', unit: 'piece', price: 12800, priceStatus: 'confirmed', art: 'lamp', style: ['artdeco', 'classic', 'luxury'], tags: ['applique', 'applique murale', 'luminaire', 'lampe', 'eclairage'] }),
  prod('p_chaise', 'b_atlasmob', { name: T('Chaise en rotin', 'Rattan chair', 'كرسي خيزران'), cat: 'finition', sub: 'mobilier', unit: 'piece', price: 18500, priceStatus: 'confirmed', art: 'chair', style: ['bohemian', 'mediterranean', 'natural'], tags: ['chaise', 'rotin', 'mobilier'] }),
  prod('p_miroir', 'b_lumen', { name: T('Miroir arche', 'Arched mirror', 'مرآة مقوسة'), cat: 'finition', sub: 'decoration', unit: 'piece', price: 21000, priceStatus: 'indicative', art: 'mirror', style: ['mediterranean', 'natural', 'classic'], tags: ['miroir', 'decoration'] }),
  prod('p_vase', 'b_lumen', { name: T('Vase en terre cuite', 'Terracotta vase', 'مزهرية فخارية'), cat: 'finition', sub: 'decoration', unit: 'piece', price: 4500, priceStatus: 'confirmed', art: 'vase', style: ['bohemian', 'mediterranean', 'rustic'], tags: ['vase', 'decoration', 'terre cuite'] }),
];

export const POSTS = [
  { id: 'po1', bizId: 'b_qawaid', kind: 'realisation', service: 'construction', img: 'svc-construction', title: T('Villa R+2 — structure achevée', 'R+2 villa — structure complete', 'فيلا R+2 — اكتمال الهيكل'), text: T('Fin du gros œuvre après les contrôles de ferraillage à chaque niveau.', 'Structural works completed after rebar checks at every level.', 'انتهاء الأشغال الكبرى بعد مراقبة التسليح في كل طابق.'), at: now - 3 * D },
  { id: 'po2', bizId: 'b_dardeco', kind: 'inspiration', service: 'decoration', style: 'natural', img: 'style-natural', title: T('Salon naturel, lumière d\'arche', 'Natural living room, arched light', 'صالون طبيعي بضوء القوس'), text: T('Enduit à la chaux, lin et bois clair.', 'Lime plaster, linen and light wood.', 'طلاء جيري، كتان وخشب فاتح.'), at: now - 1 * D },
  { id: 'po3', bizId: 'b_zellige', kind: 'realisation', service: 'renovation', style: 'mediterranean', img: 'style-mediterranean', title: T('Patio méditerranéen', 'Mediterranean patio', 'فناء متوسطي'), text: T('Zellige et tomettes posés à la main.', 'Hand-laid zellige and terracotta.', 'زليج وبلاط فخاري يدوي.'), at: now - 5 * D },
  { id: 'po4', bizId: 'b_mimar', kind: 'realisation', service: 'construction', img: 'hero', title: T('Maison à patio — Hydra', 'Patio house — Hydra', 'بيت بفناء — حيدرة'), text: T('Volumes simples, ombre profonde et terrasse plantée.', 'Simple volumes, deep shade and a planted terrace.', 'أحجام بسيطة، ظل عميق وسطح مزروع.'), at: now - 8 * D },
  { id: 'po5', bizId: 'b_dardeco', kind: 'inspiration', service: 'decoration', style: 'artdeco', img: 'style-artdeco', title: T('Salon Art déco émeraude', 'Emerald Art Deco lounge', 'صالون آرت ديكو زمردي'), text: T('Velours émeraude et laiton brossé.', 'Emerald velvet and brushed brass.', 'مخمل زمردي ونحاس مصقول.'), at: now - 2 * D },
  { id: 'po6', bizId: 'b_lawn', kind: 'realisation', service: 'renovation', img: 'svc-renovation', title: T('Appartement à reprendre — avant travaux', 'Apartment to renovate — before works', 'شقة للتجديد — قبل الأشغال'), text: T('Diagnostic, dépose et préparation des supports.', 'Assessment, strip-out and surface preparation.', 'تشخيص، نزع وتحضير الأسطح.'), at: now - 6 * D },
  { id: 'po7', bizId: 'b_dardeco', kind: 'inspiration', service: 'decoration', style: 'industrial', img: 'style-industrial', title: T('Loft industriel', 'Industrial loft', 'لوفت صناعي'), text: T('Béton, cuir cognac et verrière.', 'Concrete, cognac leather and glazing.', 'خرسانة، جلد كونياك وواجهة زجاجية.'), at: now - 4 * D },
  { id: 'po8', bizId: 'b_bina', kind: 'realisation', service: 'construction', img: 'svc-promotion', title: T('Résidence livrée', 'Residence delivered', 'إقامة مسلّمة'), text: T('Façade enduite et garde-corps vitrés.', 'Rendered façade and glass balustrades.', 'واجهة مطلية ودرابزين زجاجي.'), at: now - 12 * D },
  { id: 'po9', bizId: 'b_dardeco', kind: 'inspiration', service: 'decoration', style: 'bohemian', img: 'style-bohemian', title: T('Séjour bohème', 'Bohemian living room', 'صالون بوهيمي'), text: T('Motifs tissés et rotin.', 'Woven patterns and rattan.', 'زخارف منسوجة وخيزران.'), at: now - 7 * D },
].map((p) => ({ status: 'approved', demo: true, likes: [], comments: [], rightsDeclared: true, ...p }));

// Promotions : null = information non communiquée (affichée comme telle, jamais inventée).
const promo = (id, o) => ({ id, demo: true, gallery: [], documents: [], amenities: [], payment: null, delivery: null, progress: null, floors: null, updatedAt: now - 10 * D, ...o });
const u = (type, surface, price, total, sold, reserved) => ({ type, surface, price, total, sold, reserved });
export const PROMOTIONS = [
  promo('pr_sable', { name: 'Résidence Les Dunes', bizId: 'b_tiziri', wilaya: '16', zone: 'ruisseau', status: 'construction', progress: 60, floors: 9, seed: 11, delivery: T('Prévue fin 2027 (communiquée par le promoteur)', 'Planned end 2027 (stated by developer)', 'مرتقبة نهاية 2027 (حسب المرقّي)'),
    amenities: [T('Parking sous-sol', 'Underground parking', 'موقف تحت أرضي'), T('Ascenseurs', 'Lifts', 'مصاعد'), T('Gardiennage', 'Security', 'حراسة')], payment: T('Paiement échelonné selon l\'avancement (VSP)', 'Staged payments by progress (off-plan sale)', 'دفع بالتقسيط حسب التقدم (البيع على التصاميم)'),
    units: [u('F2', 62, 18600000, 24, 14, 4), u('F3', 88, 26400000, 36, 20, 6), u('F4', 112, 33600000, 18, 9, 2)], documents: [{ name: T('Brochure (démo)', 'Brochure (demo)', 'كتيب (تجريبي)'), kind: 'plan' }] }),
  promo('pr_azur', { name: 'Les Terrasses d\'Azur', bizId: 'b_sahel', wilaya: '16', zone: 'cheraga', status: 'plan', floors: 6, seed: 23,
    amenities: [T('Vue mer partielle', 'Partial sea view', 'إطلالة جزئية على البحر'), T('Jardin commun', 'Shared garden', 'حديقة مشتركة')],
    units: [u('F3', 95, null, 20, 3, 5), u('F4', 128, null, 16, 2, 2), u('F5', 160, null, 6, 0, 1)] }),
  promo('pr_nakhil', { name: 'Résidence Dar Ennakhil', bizId: 'b_tiziri', wilaya: '16', zone: 'kouba', status: 'delivered', floors: 7, seed: 5, delivery: T('Livrée', 'Delivered', 'مسلّمة'),
    amenities: [T('Parking', 'Parking', 'موقف'), T('Local commercial au RDC', 'Ground-floor retail', 'محلات بالطابق الأرضي')], payment: T('Paiement comptant ou crédit bancaire', 'Cash or bank loan', 'نقدًا أو بقرض بنكي'),
    units: [u('F3', 84, 23500000, 28, 26, 1), u('F4', 105, 29400000, 14, 13, 0)] }),
  promo('pr_aube', { name: 'Les Jardins de l\'Aube', bizId: 'b_tiziri', wilaya: '16', zone: 'bab-ezzouar', status: 'construction', progress: null, floors: 11, seed: 37,
    amenities: [T('Espace enfants', 'Play area', 'فضاء للأطفال'), T('Ascenseurs', 'Lifts', 'مصاعد')],
    units: [u('F2', 58, 15100000, 30, 12, 6), u('F3', 80, 20800000, 44, 15, 9), u('F4', 101, null, 20, 4, 3)] }),
  promo('pr_bahia', { name: 'Résidence El Bahia', bizId: 'b_bahia', wilaya: '31', zone: 'bir-el-djir', status: 'construction', progress: 35, floors: 10, seed: 41,
    amenities: [T('Parking', 'Parking', 'موقف'), T('Salle de sport', 'Gym', 'قاعة رياضة')],
    units: [u('F3', 90, 16200000, 40, 10, 8), u('F4', 118, 21200000, 24, 5, 4)] }),
  promo('pr_pins', { name: 'Le Belvédère des Pins', bizId: 'b_sahel', wilaya: '16', zone: 'ouled-fayet', status: 'plan', floors: 5, seed: 53,
    units: [u('F4', 120, 34800000, 12, 1, 2), u('F5', 150, 43500000, 6, 0, 1)] }),
];

export const PROJECTS = [
  { id: 'prj_villa', ownerId: 'u_sara', service: 'construction', formula: 1, demo: true, title: T('Maison familiale R+1 — Draria', 'Two-storey family house — Draria', 'منزل عائلي بطابقين — الدرارية'),
    answers: { type: 'r1', land: 'titled', cu: 'yes', plans: 'none', wilaya: '16', budget: 'b3', included: ['bet_full'] }, checks: { 1: [0, 1, 2, 3], 2: [0, 1, 2] }, chapter: 4,
    collabs: [{ bizId: 'b_qawaid', status: 'confirmed', scope: ['architecture', 'structure', 'permis', 'suivi', 'gros_oeuvre'], at: now - 6 * D }],
    budget: 26000000, expenses: [{ id: 'e1', label: T('Levé topographique', 'Topographic survey', 'رفع طوبوغرافي'), amount: 60000, at: now - 20 * D }], createdAt: now - 30 * D },
];

export const CONVERSATIONS = [
  { id: 'c_villa_bet', kind: 'project', projectId: 'prj_villa', clientId: 'u_sara', bizId: 'b_qawaid', createdAt: now - 6 * D,
    messages: [
      { id: 'm1', from: 'b_qawaid', text: T('Bonjour, nous avons bien reçu le certificat d\'urbanisme. Nous préparons l\'esquisse.', 'Hello, we received the planning certificate. We are preparing the sketch.', 'مرحبًا، استلمنا شهادة التعمير. نحن نحضّر الرسم الأولي.'), at: now - 5 * D },
      { id: 'm2', from: 'u_sara', text: T('Merci ! Je souhaite une cuisine ouverte sur le séjour.', 'Thanks! I would like an open kitchen onto the living room.', 'شكرًا! أريد مطبخًا مفتوحًا على الصالون.'), at: now - 5 * D + 3600e3 },
      { id: 'm3', from: 'b_qawaid', text: T('Noté. Rendez-vous sur le terrain samedi pour le relevé.', 'Noted. Site visit on Saturday for the survey.', 'تم. موعدنا في الأرض يوم السبت للرفع.'), at: now - 1 * D },
    ] },
];

export const NOTIFICATIONS = [
  { id: 'n1', userId: 'u_sara', kind: 'message', title: T('Qawaïd Études', 'Qawaïd Études', 'قواعد للدراسات'), body: T('Rendez-vous sur le terrain samedi pour le relevé.', 'Site visit on Saturday for the survey.', 'موعدنا في الأرض يوم السبت للرفع.'), link: 'conv-c_villa_bet', at: now - 1 * D, read: false },
  { id: 'n2', userId: 'u_sara', kind: 'promo', title: T('Résidence Les Dunes', 'Résidence Les Dunes', 'إقامة الكثبان'), body: T('Mise à jour de l\'inventaire F3.', 'F3 inventory updated.', 'تحديث مخزون F3.'), link: 'promo-pr_sable', at: now - 2 * D, read: true },
  { id: 'n3', userId: 'u_admin', kind: 'application', title: T('Nouvelle candidature Business', 'New Business application', 'طلب أعمال جديد'), body: T('Rénov Express Kouba', 'Rénov Express Kouba', 'Rénov Express Kouba'), link: 'admin-b_renovexpress', at: now - 2 * D, read: false },
  { id: 'n4', userId: 'u_pending', kind: 'application', title: T('Candidature reçue', 'Application received', 'تم استلام الطلب'), body: T('Votre profil sera visible après validation.', 'Your profile will be visible once approved.', 'سيظهر ملفك بعد الموافقة.'), link: 'espace-pro', at: now - 2 * D, read: false },
];
