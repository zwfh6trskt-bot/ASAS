// Contenus éditoriaux des services (trilingues). Indicatifs : à faire valider juridiquement avant lancement.
const T = (fr, en, ar) => ({ fr, en, ar });

/* ------------------------------------------------------------------ */
/* Services                                                            */
/* ------------------------------------------------------------------ */
export const SERVICES = [
  { id: 'construction', icon: 'helmet', img: 'svc-construction', title: T('Construction\nde A à Z', 'Construction\nfrom A to Z', 'البناء\nمن الألف إلى الياء'), sub: T('De votre terrain à votre maison', 'From your plot to your home', 'من أرضك إلى منزلك'),
    story: T("L'histoire de construire sa propre maison", 'The story of building your own home', 'حكاية بناء منزلك') },
  { id: 'renovation', icon: 'roller', img: 'svc-renovation', title: T('Rénovation', 'Renovation', 'الترميم والتجديد'), sub: T('Transformez vos espaces', 'Transform your spaces', 'حوّل مساحاتك'),
    story: T("L'histoire de transformer un espace existant", 'The story of transforming an existing space', 'حكاية تحويل مساحة قائمة') },
  { id: 'decoration', icon: 'sofa', img: 'svc-decoration', title: T('Décoration &\nAménagement', 'Decoration &\nInteriors', 'الديكور\nوالتهيئة'), sub: T('Imaginez votre univers', 'Imagine your world', 'تخيّل عالمك'),
    story: T("L'histoire de créer un espace qui nous ressemble", 'The story of creating a space that feels like us', 'حكاية مساحة تشبهنا') },
  { id: 'promotion', icon: 'house', img: 'svc-promotion', title: T('Promotion\nImmobilière', 'Property\nDevelopments', 'الترقية\nالعقارية'), sub: T('Trouvez votre futur logement', 'Find your future home', 'جد مسكنك المستقبلي'),
    story: T('Découvrir et comparer les projets des promoteurs', "Discover and compare developers' projects", 'اكتشف وقارن مشاريع المرقّين') },
];

/* ------------------------------------------------------------------ */
/* Activités professionnelles et prestations (pour éviter les doublons) */
/* ------------------------------------------------------------------ */
export const ACTIVITIES = {
  architecte: T('Architecte', 'Architect', 'مهندس معماري'),
  bet: T("Bureau d'études", 'Engineering firm', 'مكتب دراسات'),
  ingenieur: T('Ingénieur', 'Engineer', 'مهندس'),
  geotechnique: T('Laboratoire de sol', 'Soil laboratory', 'مخبر التربة'),
  geometre: T('Géomètre-expert', 'Land surveyor', 'خبير عقاري (مسّاح)'),
  entreprise: T('Entreprise de bâtiment', 'Building company', 'مؤسسة بناء'),
  entrepreneur: T('Entrepreneur', 'Contractor', 'مقاول'),
  artisan: T('Artisan', 'Craftsman', 'حرفي'),
  decorateur: T("Architecte d'intérieur / décoratrice", 'Interior designer', 'مصمم ديكور داخلي'),
  magasin: T('Magasin', 'Store', 'متجر'),
  promoteur: T('Promoteur immobilier', 'Property developer', 'مرقّي عقاري'),
};
export const TRADES = {
  plombier: T('Plombier', 'Plumber', 'سبّاك'), electricien: T('Électricien', 'Electrician', 'كهربائي'), carreleur: T('Carreleur', 'Tiler', 'مبلّط'),
  menuisier: T('Menuisier', 'Carpenter', 'نجّار'), peintre: T('Peintre', 'Painter', 'دهّان'), macon: T('Maçon', 'Mason', 'بنّاء'),
  etancheur: T('Étancheur', 'Waterproofer', 'عامل عزل مائي'), platrier: T('Plâtrier / staffeur', 'Plasterer', 'جبّاس'), ferronnier: T('Ferronnier', 'Metalworker', 'حدّاد'),
};
export const PRESTATIONS = {
  architecture: T('Conception architecturale', 'Architectural design', 'التصميم المعماري'),
  structure: T('Étude de structure (génie civil)', 'Structural engineering', 'دراسة الهيكل (الهندسة المدنية)'),
  etude_sol: T('Étude de sol', 'Soil study', 'دراسة التربة'),
  topo: T('Levé topographique / bornage', 'Topographic survey', 'الرفع الطوبوغرافي'),
  permis: T('Montage du dossier de permis', 'Permit application file', 'إعداد ملف رخصة البناء'),
  suivi: T('Suivi de chantier', 'Site supervision', 'متابعة الورشة'),
  gros_oeuvre: T('Gros œuvre', 'Structural works', 'الأشغال الكبرى'),
  second_oeuvre: T('Second œuvre', 'Fit-out works', 'أشغال التشطيب الثانوية'),
  plomberie: T('Plomberie', 'Plumbing', 'السباكة'), electricite: T('Électricité', 'Electrical', 'الكهرباء'),
  menuiserie: T('Menuiseries', 'Joinery', 'النجارة'), carrelage: T('Carrelage', 'Tiling', 'التبليط'),
  peinture: T('Peinture & enduits', 'Painting & plaster', 'الدهن والطلاء'), etancheite: T('Étanchéité', 'Waterproofing', 'العزل المائي'),
  decoration: T('Décoration & aménagement', 'Decoration & interiors', 'الديكور والتهيئة'),
  materiaux: T('Matériaux & fournitures', 'Materials & supplies', 'مواد ولوازم'),
};

/* ------------------------------------------------------------------ */
/* Construction — 12 chapitres du terrain aux clés (§8.1)               */
/* Références : loi 90-29 relative à l'aménagement et l'urbanisme ;     */
/* décret exécutif 15-19 (25/01/2015) modifié par le DE 20-342 ;        */
/* règles parasismiques RPA 99/2003. À vérifier à chaque mise à jour.   */
/* ------------------------------------------------------------------ */
export const CHAPTERS = [
  { id: 1, icon: 'sparkle', prest: [], pros: ['architecte'],
    title: T('Le projet et le besoin', 'The project and the need', 'المشروع والحاجة'),
    story: T("Tout commence par une image : la maison que vous imaginez, la famille qui y vivra, le rythme de vos journées.", 'It all starts with an image: the house you picture, the family who will live there, the rhythm of your days.', 'كل شيء يبدأ بصورة: البيت الذي تتخيله، العائلة التي ستسكنه، وإيقاع أيامك.'),
    what: [T('Définir le type de maison, le nombre de niveaux et de pièces', 'Define the house type, number of floors and rooms', 'تحديد نوع البيت وعدد الطوابق والغرف'), T("Préciser l'usage : familial, commerce au rez-de-chaussée, location", 'Clarify the use: family, ground-floor shop, rental', 'تحديد الاستعمال: عائلي، محل في الطابق الأرضي، كراء'), T('Évaluer votre capacité financière et le mode de financement', 'Assess your budget and how it will be financed', 'تقدير قدرتك المالية وطريقة التمويل'), T('Fixer vos priorités et un horizon de temps réaliste', 'Set your priorities and a realistic timeline', 'تحديد أولوياتك وأجل زمني واقعي')],
    docs: { client: [T('Liste de vos besoins et envies', 'List of needs and wishes', 'قائمة احتياجاتك ورغباتك'), T('Budget prévisionnel', 'Provisional budget', 'ميزانية تقديرية')], pros: [], admin: [] },
    watch: [T('Prévoyez une réserve pour imprévus dès le départ.', 'Plan a contingency reserve from day one.', 'خصّص احتياطًا للطوارئ منذ البداية.')] },
  { id: 2, icon: 'map', prest: ['topo'], pros: ['geometre'],
    title: T('Le terrain', 'The plot', 'قطعة الأرض'),
    story: T("Le terrain est la première page concrète de l'histoire. Avant de l'aimer, il faut le connaître.", 'The plot is the first concrete page of the story. Before loving it, get to know it.', 'الأرض هي أول صفحة ملموسة في الحكاية. قبل أن تحبها، يجب أن تعرفها.'),
    what: [T('Rechercher ou confirmer le terrain', 'Find or confirm the plot', 'البحث عن الأرض أو تأكيدها'), T('Vérifier la situation juridique : titre de propriété publié, indivision, servitudes', 'Check legal status: registered title, joint ownership, easements', 'التحقق من الوضعية القانونية: سند ملكية مشهر، شيوع، ارتفاقات'), T("Faire réaliser un levé topographique et, si besoin, un bornage", 'Commission a topographic survey and, if needed, boundary marking', 'إنجاز رفع طوبوغرافي وتحديد الحدود عند الحاجة'), T("Vérifier l'accès et la proximité des réseaux (eau, électricité, gaz, assainissement)", 'Check access and utility networks (water, power, gas, sewer)', 'التحقق من المنفذ وقرب الشبكات (ماء، كهرباء، غاز، صرف صحي)')],
    docs: { client: [T('Acte de propriété publié (ou livret foncier lorsqu\'il existe)', 'Registered deed (or land book where available)', 'عقد الملكية المشهر (أو الدفتر العقاري إن وجد)'), T('Pièce d\'identité', 'ID document', 'وثيقة الهوية')], pros: [T('Levé topographique — géomètre-expert', 'Topographic survey — surveyor', 'رفع طوبوغرافي — خبير عقاري'), T('Vérification de l\'acte — notaire', 'Deed check — notary', 'التحقق من العقد — موثّق')], admin: [T('Informations de la conservation foncière', 'Land registry information', 'معلومات المحافظة العقارية')] },
    watch: [T("Un terrain en indivision ou sans titre publié peut bloquer le permis de construire.", 'Joint ownership or an unregistered title can block the building permit.', 'الأرض في الشيوع أو بلا سند مشهر قد تعرقل رخصة البناء.')] },
  { id: 3, icon: 'stamp', prest: [], pros: ['architecte'],
    title: T('Urbanisme et démarches', 'Planning rules', 'التعمير والإجراءات'),
    story: T("Chaque commune a ses règles. Les connaître tôt, c'est dessiner une maison qui pourra exister.", 'Every municipality has its rules. Knowing them early means drawing a house that can actually exist.', 'لكل بلدية قواعدها. معرفتها مبكرًا تعني رسم بيت يمكن أن يرى النور.'),
    what: [T("Demander le certificat d'urbanisme auprès de l'APC (guichet unique communal)", 'Request the planning certificate at the municipality (one-stop shop)', 'طلب شهادة التعمير لدى البلدية (الشباك الوحيد)'), T('Identifier les règles applicables : hauteur, emprise, reculs, servitudes (PDAU / POS)', 'Identify applicable rules: height, footprint, setbacks, easements (PDAU / POS)', 'تحديد القواعد المطبقة: العلو، مساحة البناء، الارتدادات، الارتفاقات (PDAU / POS)'), T('Adapter le programme aux droits à construire', 'Adapt the brief to the building rights', 'تكييف البرنامج مع حقوق البناء')],
    docs: { client: [T('Demande de certificat d\'urbanisme', 'Planning certificate request', 'طلب شهادة التعمير'), T('Plan de situation du terrain', 'Site location plan', 'مخطط موقع الأرض')], pros: [], admin: [T("Certificat d'urbanisme — délivré par le président de l'APC", 'Planning certificate — issued by the municipal president', 'شهادة التعمير — يسلمها رئيس المجلس الشعبي البلدي')] },
    watch: [T("Le certificat indique les règles, il n'autorise pas à construire.", 'The certificate states the rules; it does not authorise construction.', 'الشهادة تبيّن القواعد ولا ترخّص البناء.')] },
  { id: 4, icon: 'team', prest: [], pros: ['architecte', 'bet', 'ingenieur', 'geotechnique'],
    title: T("Constituer l'équipe", 'Building the team', 'تكوين الفريق'),
    story: T("Une maison se construit à plusieurs mains. Voici le moment de choisir celles en qui vous aurez confiance.", 'A house is built by many hands. Now is the time to choose the ones you will trust.', 'البيت تبنيه أيادٍ كثيرة. حان وقت اختيار من تثق بهم.'),
    what: [T('Choisir un architecte agréé', 'Choose a licensed architect', 'اختيار مهندس معماري معتمد'), T("Associer un ingénieur en génie civil ou un bureau d'études agréé pour la structure", 'Bring in a licensed civil engineer or engineering firm for the structure', 'إشراك مهندس مدني أو مكتب دراسات معتمد للهيكل'), T('Prévoir une étude de sol par un laboratoire spécialisé', 'Plan a soil study with a specialised laboratory', 'برمجة دراسة للتربة لدى مخبر متخصص'), T('Vérifier ce que chaque intervenant inclut déjà, pour ne pas payer deux fois', 'Check what each party already includes, to avoid paying twice', 'التحقق مما يشمله كل متدخل لتفادي الدفع مرتين')],
    docs: { client: [T('Contrats ou conventions de mission', 'Engagement contracts', 'عقود أو اتفاقيات المهام')], pros: [T('Attestations d\'agrément des intervenants', "Practitioners' licences", 'شهادات اعتماد المتدخلين')], admin: [] },
    watch: [T('Les plans du permis doivent être établis par un architecte et un ingénieur en génie civil agréés.', 'Permit drawings must be prepared by a licensed architect and civil engineer.', 'يجب أن يُعدّ مخططات الرخصة مهندس معماري ومهندس مدني معتمدان.')] },
  { id: 5, icon: 'ruler', prest: ['architecture', 'structure', 'etude_sol', 'topo'], pros: ['architecte', 'bet', 'geotechnique'],
    title: T('Études et conception', 'Studies and design', 'الدراسات والتصميم'),
    story: T("Votre idée prend des lignes, des cotes, des matières. La maison existe d'abord sur le papier.", 'Your idea takes on lines, dimensions, materials. The house first exists on paper.', 'فكرتك تتحول إلى خطوط وأبعاد ومواد. البيت يوجد أولًا على الورق.'),
    what: [T('Relevés et étude géotechnique du sol', 'Surveys and geotechnical soil study', 'الرفع ودراسة التربة الجيوتقنية'), T('Esquisse, avant-projet puis plans architecturaux (plans, coupes, façades)', 'Sketch, preliminary design, then architectural drawings', 'رسم أولي، مشروع تمهيدي ثم المخططات المعمارية'), T('Étude de structure et plans de ferraillage, conformes aux règles parasismiques', 'Structural study and rebar drawings, compliant with seismic rules', 'دراسة الهيكل ومخططات التسليح وفق القواعد المضادة للزلازل'), T('Plans des lots techniques : plomberie, électricité', 'Technical drawings: plumbing, electrical', 'مخططات الشبكات: السباكة والكهرباء')],
    docs: { client: [T('Validation écrite des plans', 'Written approval of drawings', 'موافقة مكتوبة على المخططات')], pros: [T('Rapport d\'étude de sol', 'Soil report', 'تقرير دراسة التربة'), T('Plans architecturaux signés', 'Signed architectural drawings', 'مخططات معمارية موقعة'), T('Note de calcul et plans de structure', 'Structural calculations and drawings', 'مذكرة حساب ومخططات الهيكل')], admin: [] },
    watch: [T("L'Algérie est en grande partie en zone sismique : le respect du RPA 99 / version 2003 n'est pas négociable.", 'Much of Algeria is seismic: compliance with RPA 99 / 2003 is non-negotiable.', 'جزء كبير من الجزائر منطقة زلزالية: احترام RPA 99 / نسخة 2003 غير قابل للتفاوض.')] },
  { id: 6, icon: 'wallet', prest: [], pros: ['entreprise', 'entrepreneur', 'bet'],
    title: T('Budget et organisation', 'Budget and planning', 'الميزانية والتنظيم'),
    story: T("Le rêve rencontre les chiffres. Bien organisé, il devient un plan que l'on peut suivre.", 'The dream meets the figures. Well organised, it becomes a plan you can follow.', 'الحلم يلتقي بالأرقام. إذا نُظّم جيدًا يصبح خطة يمكن اتباعها.'),
    what: [T('Établir un devis quantitatif et estimatif', 'Prepare a bill of quantities and estimate', 'إعداد كشف كمي وتقديري'), T('Comparer plusieurs devis sur une base identique', 'Compare several quotes on the same basis', 'مقارنة عدة عروض على نفس الأساس'), T('Choisir les intervenants et signer des contrats clairs', 'Choose contractors and sign clear contracts', 'اختيار المتدخلين وإمضاء عقود واضحة'), T('Construire le calendrier et l\'échéancier de paiement', 'Build the schedule and payment plan', 'إعداد الرزنامة وجدول الدفع')],
    docs: { client: [T('Contrats signés', 'Signed contracts', 'عقود موقعة'), T('Échéancier de paiement', 'Payment schedule', 'جدول الدفع')], pros: [T('Devis détaillés', 'Detailed quotes', 'عروض أسعار مفصلة'), T('Planning des travaux', 'Works schedule', 'رزنامة الأشغال')], admin: [] },
    watch: [T('Payez par étapes réalisées et vérifiées, jamais tout d\'avance.', 'Pay per completed and checked stage, never everything upfront.', 'ادفع حسب المراحل المنجزة والمراقَبة، لا مسبقًا كاملًا.')] },
  { id: 7, icon: 'doc', prest: ['permis'], pros: ['architecte', 'bet'],
    title: T('Permis de construire', 'Building permit', 'رخصة البناء'),
    story: T("Le moment où votre maison reçoit le droit d'exister. Un dossier complet fait gagner des semaines.", 'The moment your house is granted the right to exist. A complete file saves weeks.', 'اللحظة التي يحصل فيها بيتك على حق الوجود. الملف الكامل يوفّر أسابيع.'),
    what: [T("Constituer le dossier : volet administratif, architectural et technique", 'Assemble the file: administrative, architectural and technical parts', 'تكوين الملف: الشق الإداري والمعماري والتقني'), T("Déposer au guichet unique compétent (commune, ou wilaya selon le projet)", 'File at the relevant one-stop shop (municipality, or wilaya depending on the project)', 'الإيداع لدى الشباك الوحيد المختص (البلدية أو الولاية حسب المشروع)'), T('Suivre l\'instruction et répondre aux éventuelles réserves', 'Follow the review and answer any requests', 'متابعة الدراسة والرد على التحفظات المحتملة')],
    docs: { client: [T('Demande de permis et titre de propriété', 'Permit application and title deed', 'طلب الرخصة وسند الملكية')], pros: [T('Plans de situation, de masse, plans, coupes et façades signés', 'Signed site, block, floor, section and elevation plans', 'مخططات الموقع والكتلة والمساقط والمقاطع والواجهات موقعة'), T('Étude génie civil signée', 'Signed structural study', 'دراسة الهندسة المدنية موقعة')], admin: [T('Arrêté de permis de construire', 'Building permit decision', 'قرار رخصة البناء')] },
    watch: [T("Aucun travaux avant la délivrance du permis. Les délais d'instruction sont fixés par la réglementation (DE 15-19 modifié) : renseignez-vous auprès du guichet unique.", 'No works before the permit is issued. Review times are set by regulation (amended EO 15-19): ask the one-stop shop.', 'لا أشغال قبل تسليم الرخصة. آجال الدراسة يحددها التنظيم (المرسوم 15-19 المعدل): استعلم لدى الشباك الوحيد.')] },
  { id: 8, icon: 'crane', prest: ['gros_oeuvre'], pros: ['entreprise', 'entrepreneur', 'geometre'],
    title: T('Ouverture du chantier', 'Opening the site', 'فتح الورشة'),
    story: T('Le premier matin du chantier. La maison quitte le papier pour la terre.', 'The first morning on site. The house leaves paper for the ground.', 'أول صباح في الورشة. البيت يغادر الورق إلى الأرض.'),
    what: [T("Déclarer l'ouverture du chantier à l'APC", 'Declare the start of works to the municipality', 'التصريح بفتح الورشة لدى البلدية'), T('Afficher le panneau de chantier avec les références du permis', 'Display the site sign with permit references', 'تعليق لافتة الورشة بمراجع الرخصة'), T('Installer clôture, eau et électricité provisoires', 'Set up fencing, temporary water and power', 'تركيب السياج والماء والكهرباء المؤقتة'), T("Implanter le bâtiment sur le terrain (piquetage)", 'Set out the building on the plot', 'تعيين حدود البناية على الأرض')],
    docs: { client: [T("Déclaration d'ouverture de chantier", 'Start-of-works declaration', 'تصريح فتح الورشة')], pros: [T("PV d'implantation", 'Setting-out report', 'محضر التعيين')], admin: [] },
    watch: [T('Photographiez le terrain avant travaux : utile en cas de litige.', 'Photograph the plot before works: useful in case of dispute.', 'صوّر الأرض قبل الأشغال: مفيد في حال النزاع.')] },
  { id: 9, icon: 'hammer', prest: ['gros_oeuvre'], pros: ['entreprise', 'entrepreneur', 'artisan'],
    title: T('Les travaux', 'The works', 'الأشغال'),
    story: T('Fondations, poteaux, planchers : la structure monte, étage après étage.', 'Foundations, columns, slabs: the structure rises, floor after floor.', 'الأساسات، الأعمدة، البلاطات: الهيكل يرتفع طابقًا بعد طابق.'),
    what: [T('Terrassement et fondations', 'Earthworks and foundations', 'الحفر والأساسات'), T('Infrastructure : longrines, dallage ou vide sanitaire', 'Substructure: ground beams, slab or crawl space', 'البنية التحتية: الروافد الأرضية والبلاطة'), T('Poteaux, poutres, planchers', 'Columns, beams, slabs', 'الأعمدة والروافد والبلاطات'), T('Murs, cloisons et escaliers', 'Walls, partitions and stairs', 'الجدران والحواجز والسلالم')],
    docs: { client: [T('Journal photo du chantier', 'Site photo log', 'سجل صور الورشة')], pros: [T('Bons de livraison béton et acier', 'Concrete and steel delivery notes', 'وصولات تسليم الخرسانة والحديد')], admin: [] },
    watch: [T('Faites vérifier le ferraillage avant chaque coulage de béton.', 'Have the rebar checked before every concrete pour.', 'اطلب فحص التسليح قبل كل صبّ للخرسانة.')] },
  { id: 10, icon: 'eye', prest: ['suivi'], pros: ['architecte', 'bet', 'ingenieur'],
    title: T('Suivi et contrôle', 'Supervision and control', 'المتابعة والمراقبة'),
    story: T("Une bonne maison est une maison regardée de près. Chaque visite protège votre investissement.", 'A good house is one watched closely. Every visit protects your investment.', 'البيت الجيد هو بيت يُراقَب عن قرب. كل زيارة تحمي استثمارك.'),
    what: [T('Visites régulières et comptes rendus', 'Regular visits and reports', 'زيارات منتظمة ومحاضر'), T('Contrôle de conformité aux plans', 'Compliance with drawings', 'مراقبة المطابقة للمخططات'), T('Suivi de la qualité, des quantités et de l\'avancement', 'Track quality, quantities and progress', 'متابعة الجودة والكميات والتقدم'), T('Gestion des changements et dépenses supplémentaires', 'Manage changes and extra costs', 'تسيير التعديلات والمصاريف الإضافية')],
    docs: { client: [T('Validation écrite des modifications', 'Written approval of changes', 'موافقة مكتوبة على التعديلات')], pros: [T('Comptes rendus de visite', 'Visit reports', 'محاضر الزيارات'), T('Situations de travaux', 'Progress statements', 'كشوف الأشغال')], admin: [] },
    watch: [T('Toute modification se décide par écrit, avec son coût.', 'Every change is decided in writing, with its cost.', 'كل تعديل يُقرّر كتابيًا مع تكلفته.')] },
  { id: 11, icon: 'roller', prest: ['second_oeuvre', 'etancheite', 'plomberie', 'electricite', 'menuiserie', 'carrelage', 'peinture'], pros: ['artisan', 'entreprise', 'magasin'],
    title: T('Second œuvre et finitions', 'Fit-out and finishes', 'التشطيبات'),
    story: T('La maison prend sa voix : la lumière, l\'eau, les matières, les couleurs.', 'The house finds its voice: light, water, materials, colours.', 'البيت يجد صوته: الضوء، الماء، المواد، الألوان.'),
    what: [T('Étanchéité des terrasses', 'Roof waterproofing', 'عزل السطوح'), T('Menuiseries, plomberie, électricité', 'Joinery, plumbing, electrical', 'النجارة والسباكة والكهرباء'), T('Enduits, revêtements et peinture', 'Plaster, flooring and paint', 'الطلاء والتلبيس والدهن'), T('Équipements : cuisine, sanitaires, luminaires', 'Fixtures: kitchen, sanitary, lighting', 'التجهيزات: المطبخ، الصحيات، الإنارة')],
    docs: { client: [T('Choix des matériaux validés', 'Approved material choices', 'اختيارات المواد المعتمدة')], pros: [T('Garanties et fiches techniques', 'Warranties and data sheets', 'الضمانات والبطاقات التقنية')], admin: [] },
    watch: [T("Testez l'étanchéité et les réseaux avant de fermer murs et sols.", 'Test waterproofing and networks before closing walls and floors.', 'اختبر العزل والشبكات قبل غلق الجدران والأرضيات.')] },
  { id: 12, icon: 'key', prest: [], pros: ['architecte', 'bet'],
    title: T('Fin de chantier et remise des clés', 'Completion and handover', 'نهاية الورشة وتسليم المفاتيح'),
    story: T('La dernière page : la porte s\'ouvre, la maison est à vous.', 'The last page: the door opens, the house is yours.', 'الصفحة الأخيرة: الباب يُفتح، البيت لك.'),
    what: [T("Déposer la déclaration d'achèvement des travaux à l'APC", 'File the completion declaration with the municipality', 'إيداع تصريح انتهاء الأشغال لدى البلدية'), T('Demander le certificat de conformité lorsqu\'il est requis', 'Request the certificate of conformity where required', 'طلب شهادة المطابقة عند الاقتضاء'), T('Réception des travaux : procès-verbal, réserves, levée des réserves', 'Works acceptance: report, snags, snag clearance', 'استلام الأشغال: محضر، تحفظات، رفع التحفظات'), T('Raccordements définitifs et remise des clés', 'Final connections and key handover', 'الربط النهائي وتسليم المفاتيح')],
    docs: { client: [T("Déclaration d'achèvement", 'Completion declaration', 'تصريح الانتهاء')], pros: [T('PV de réception', 'Acceptance report', 'محضر الاستلام'), T('Plans de récolement', 'As-built drawings', 'مخططات مطابقة للإنجاز')], admin: [T('Certificat de conformité', 'Certificate of conformity', 'شهادة المطابقة')] },
    watch: [T('Gardez tous les documents : ils comptent pour la revente et les raccordements.', 'Keep every document: they matter for resale and connections.', 'احتفظ بكل الوثائق: مهمة للبيع والربط بالشبكات.')] },
];

/* ------------------------------------------------------------------ */
/* Cinq formules (§8.2) — réutilisées en rénovation (§9.3)              */
/* ------------------------------------------------------------------ */
export const FORMULAS = [
  { id: 1, icon: 'route', featured: true, title: T('Parcours personnalisé', 'Personalised journey', 'مسار مخصّص'),
    sub: T("ASAS vous pose les bonnes questions et vous guide étape par étape vers les bons professionnels.", 'ASAS asks the right questions and guides you step by step to the right professionals.', 'أساس يطرح عليك الأسئلة المناسبة ويرشدك خطوة بخطوة نحو المهنيين المناسبين.') },
  { id: 2, icon: 'layers', title: T("Bureau d'études + réalisation", 'Engineering firm + delivery', 'مكتب دراسات + إنجاز'),
    sub: T('Confier les études et la réalisation à une même structure compétente.', 'Entrust studies and delivery to one competent firm.', 'إسناد الدراسات والإنجاز لهيكل واحد مختص.') },
  { id: 3, icon: 'briefcase', title: T('Entreprise / entrepreneur', 'Company / contractor', 'مؤسسة / مقاول'),
    sub: T('Trouver une entreprise ou un entrepreneur pour exécuter les travaux.', 'Find a company or contractor to carry out the works.', 'إيجاد مؤسسة أو مقاول لتنفيذ الأشغال.') },
  { id: 4, icon: 'team', title: T('Choisir mes professionnels', 'Choose my professionals', 'أختار مهنيّيّ بنفسي'),
    sub: T('Composer vous-même votre équipe : architecte, BET, artisans…', 'Build your own team: architect, engineers, craftsmen…', 'كوّن فريقك بنفسك: معماري، مكتب دراسات، حرفيون…') },
  { id: 5, icon: 'clock', title: T('Gérer mon chantier', 'Manage my site', 'أسيّر ورشتي بنفسي'),
    sub: T('Vous connaissez le processus et pilotez vous-même votre chantier.', 'You know the process and run the site yourself.', 'تعرف المسار وتقود ورشتك بنفسك.') },
];

/* Rôles de l'équipe (formule 4) et prestations qu'ils couvrent */
export const TEAM_SLOTS = [
  { id: 'architecte', act: 'architecte', prest: 'architecture' },
  { id: 'structure', act: 'bet', prest: 'structure' },
  { id: 'etude_sol', act: 'geotechnique', prest: 'etude_sol' },
  { id: 'topo', act: 'geometre', prest: 'topo' },
  { id: 'gros_oeuvre', act: 'entreprise', prest: 'gros_oeuvre' },
  { id: 'plomberie', act: 'artisan', prest: 'plomberie', trade: 'plombier' },
  { id: 'electricite', act: 'artisan', prest: 'electricite', trade: 'electricien' },
  { id: 'carrelage', act: 'artisan', prest: 'carrelage', trade: 'carreleur' },
  { id: 'menuiserie', act: 'artisan', prest: 'menuiserie', trade: 'menuisier' },
  { id: 'peinture', act: 'artisan', prest: 'peinture', trade: 'peintre' },
];

/* ------------------------------------------------------------------ */
/* Rénovation                                                          */
/* ------------------------------------------------------------------ */
export const ROOMS = [
  { id: 'cuisine', icon: 'drop', t: T('Cuisine', 'Kitchen', 'المطبخ') },
  { id: 'sdb', icon: 'drop', t: T('Salle de bain', 'Bathroom', 'الحمام') },
  { id: 'salon', icon: 'sofa', t: T('Salon', 'Living room', 'الصالون') },
  { id: 'chambre', icon: 'house', t: T('Chambre', 'Bedroom', 'غرفة النوم') },
  { id: 'entree', icon: 'door', t: T('Entrée', 'Entrance', 'المدخل') },
  { id: 'terrasse', icon: 'sun', t: T('Terrasse', 'Terrace', 'السطح / الشرفة') },
  { id: 'autre', icon: 'plus', t: T('Autre espace', 'Other space', 'مساحة أخرى') },
];
export const WORKS = [
  { id: 'demolition', t: T('Démolition / dépose', 'Demolition / strip-out', 'الهدم / النزع'), prest: 'gros_oeuvre', cat: 'gros' },
  { id: 'plomberie', t: T('Plomberie', 'Plumbing', 'السباكة'), prest: 'plomberie', cat: 'technique' },
  { id: 'electricite', t: T('Électricité', 'Electrical', 'الكهرباء'), prest: 'electricite', cat: 'technique' },
  { id: 'carrelage', t: T('Carrelage / sols', 'Tiling / floors', 'التبليط / الأرضيات'), prest: 'carrelage', cat: 'finition' },
  { id: 'peinture', t: T('Peinture & enduits', 'Paint & plaster', 'الدهن والطلاء'), prest: 'peinture', cat: 'finition' },
  { id: 'menuiserie', t: T('Menuiseries', 'Joinery', 'النجارة'), prest: 'menuiserie', cat: 'technique' },
  { id: 'faux_plafond', t: T('Faux plafond', 'False ceiling', 'السقف المستعار'), prest: 'second_oeuvre', cat: 'finition' },
  { id: 'etancheite', t: T('Étanchéité', 'Waterproofing', 'العزل المائي'), prest: 'etancheite', cat: 'gros' },
  { id: 'equipements', t: T('Équipements (cuisine, sanitaires)', 'Fixtures (kitchen, sanitary)', 'التجهيزات (مطبخ، صحيات)'), prest: 'materiaux', cat: 'finition' },
  { id: 'deco', t: T('Décoration', 'Decoration', 'الديكور'), prest: 'decoration', cat: 'finition' },
];

/* ------------------------------------------------------------------ */
/* Décoration — neuf familles (§10.1)                                  */
/* ------------------------------------------------------------------ */
export const STYLES = [
  { id: 'natural', name: T('Naturel', 'Natural', 'طبيعي'), palette: ['#EDE4D8', '#D6C6B0', '#B08A6B', '#7C8160', '#3F3A33'],
    desc: T('Lin, bois clair, argile et plantes. Un intérieur qui respire, apaisé et lumineux.', 'Linen, light wood, clay and plants. A calm, bright interior that breathes.', 'كتان، خشب فاتح، طين ونباتات. داخل هادئ ومضيء يتنفس.'),
    subs: [T('Japandi', 'Japandi', 'جاباندي'), T('Wabi-sabi', 'Wabi-sabi', 'وابي سابي'), T('Scandinave', 'Scandinavian', 'إسكندنافي')],
    mat: [T('Lin lavé', 'Washed linen', 'كتان مغسول'), T('Chêne clair', 'Light oak', 'بلوط فاتح'), T('Enduit à la chaux', 'Lime plaster', 'طلاء جيري'), T('Terre cuite brute', 'Raw terracotta', 'فخار خام')] },
  { id: 'bohemian', name: T('Bohème', 'Bohemian', 'بوهيمي'), palette: ['#B5523B', '#D99A2B', '#2F6E6A', '#C75B6A', '#F1E6D6'],
    desc: T("Motifs, textiles tissés, rotin et couleurs franches. Un intérieur voyageur, généreux et vivant.", 'Patterns, woven textiles, rattan and bold colour. A generous, well-travelled interior.', 'زخارف، منسوجات، خيزران وألوان جريئة. داخل مسافر وسخي ونابض بالحياة.'),
    subs: [T('Boho chic', 'Boho chic', 'بوهو شيك'), T('Ethnique', 'Ethnic', 'إثني'), T('Berbère contemporain', 'Contemporary Amazigh', 'أمازيغي معاصر')],
    mat: [T('Tapis tissés', 'Woven rugs', 'زرابي منسوجة'), T('Rotin et osier', 'Rattan and wicker', 'خيزران وسلال'), T('Céramique émaillée', 'Glazed ceramic', 'خزف مطلي'), T('Coussins brodés', 'Embroidered cushions', 'وسائد مطرزة')] },
  { id: 'modern', name: T('Moderne', 'Modern', 'عصري'), palette: ['#F3F1ED', '#BDB5AA', '#A07E5A', '#2E2E2E', '#111111'],
    desc: T('Lignes nettes, contrastes maîtrisés, peu d\'objets mais bien choisis.', 'Clean lines, controlled contrast, few but well-chosen objects.', 'خطوط واضحة، تباين مدروس، قطع قليلة لكن مختارة بعناية.'),
    subs: [T('Minimaliste', 'Minimalist', 'بسيط'), T('Contemporain', 'Contemporary', 'معاصر')],
    mat: [T('Laque mate', 'Matt lacquer', 'طلاء مطفي'), T('Pierre claire', 'Pale stone', 'حجر فاتح'), T('Métal noir', 'Black metal', 'معدن أسود'), T('Verre', 'Glass', 'زجاج')] },
  { id: 'classic', name: T('Classique', 'Classic', 'كلاسيكي'), palette: ['#F1EADF', '#C2A36B', '#B9AE9F', '#6E5843', '#2F2A25'],
    desc: T('Moulures, symétrie, cheminée et lustre. Une élégance intemporelle.', 'Mouldings, symmetry, fireplace and chandelier. Timeless elegance.', 'زخارف جبسية، تناظر، مدفأة وثريا. أناقة خالدة.'),
    subs: [T('Néoclassique', 'Neoclassical', 'نيوكلاسيكي'), T('Haussmannien', 'Haussmann', 'هوسماني')],
    mat: [T('Moulures en staff', 'Plaster mouldings', 'زخارف جبسية'), T('Parquet point de Hongrie', 'Herringbone parquet', 'باركيه متعرج'), T('Laiton', 'Brass', 'نحاس أصفر'), T('Velours', 'Velvet', 'مخمل')] },
  { id: 'industrial', name: T('Industriel', 'Industrial', 'صناعي'), palette: ['#8E8A84', '#5C5852', '#8A4B2A', '#9C5A43', '#1F1F1E'],
    desc: T('Béton, acier, cuir et grandes verrières. Un esprit atelier, brut et chaleureux.', 'Concrete, steel, leather and large glazing. A raw, warm workshop spirit.', 'خرسانة، فولاذ، جلد وواجهات زجاجية كبيرة. روح ورشة خامة ودافئة.'),
    subs: [T('Loft', 'Loft', 'لوفت'), T('Urbain brut', 'Raw urban', 'حضري خام')],
    mat: [T('Béton ciré', 'Polished concrete', 'خرسانة مصقولة'), T('Acier noir', 'Black steel', 'فولاذ أسود'), T('Cuir cognac', 'Cognac leather', 'جلد كونياك'), T('Brique apparente', 'Exposed brick', 'طوب ظاهر')] },
  { id: 'mediterranean', name: T('Méditerranéen', 'Mediterranean', 'متوسطي'), palette: ['#C26A3D', '#E8D3B5', '#6B7B4A', '#3E6E8E', '#F6F0E6'],
    desc: T('Terracotta, arches, oliviers et lumière douce. La maison qui regarde la mer.', 'Terracotta, arches, olive trees and soft light. A home facing the sea.', 'فخار، أقواس، أشجار زيتون وضوء ناعم. بيت يطل على البحر.'),
    subs: [T('Andalou', 'Andalusian', 'أندلسي'), T('Arabo-mauresque', 'Moorish', 'عربي موريسكي'), T('Grec', 'Greek', 'يوناني')],
    mat: [T('Tomettes en terre cuite', 'Terracotta tiles', 'بلاط فخاري'), T('Zellige', 'Zellige', 'زليج'), T('Enduit tadelakt', 'Tadelakt plaster', 'تدلاكت'), T('Fer forgé', 'Wrought iron', 'حديد مطروق')] },
  { id: 'artdeco', name: T('Art déco', 'Art Deco', 'آرت ديكو'), palette: ['#1F4D3F', '#B89356', '#151515', '#EDE6D8', '#6B2E2E'],
    desc: T('Géométrie, laiton, velours profond et miroirs. Un glamour architectural.', 'Geometry, brass, deep velvet and mirrors. Architectural glamour.', 'هندسة، نحاس، مخمل عميق ومرايا. فخامة معمارية.'),
    subs: [T('Hollywood Regency', 'Hollywood Regency', 'هوليوود ريجنسي'), T('Néo-déco', 'Neo-deco', 'نيو ديكو')],
    mat: [T('Velours émeraude', 'Emerald velvet', 'مخمل زمردي'), T('Laiton brossé', 'Brushed brass', 'نحاس مصقول'), T('Marbre noir', 'Black marble', 'رخام أسود'), T('Miroir fumé', 'Smoked mirror', 'مرآة مدخنة')] },
  { id: 'rustic', name: T('Rustique', 'Rustic', 'ريفي'), palette: ['#8A5A36', '#B9AA95', '#E7DCCB', '#4A3B2C', '#6E744F'],
    desc: T('Poutres, pierre, cheminée et bois brut. La chaleur d\'une maison de campagne.', 'Beams, stone, fireplace and raw wood. The warmth of a country house.', 'روافد خشبية، حجر، مدفأة وخشب خام. دفء بيت ريفي.'),
    subs: [T('Campagne', 'Country', 'ريفي'), T('Chalet', 'Chalet', 'شاليه')],
    mat: [T('Pierre de taille', 'Dressed stone', 'حجر منحوت'), T('Bois massif', 'Solid wood', 'خشب صلب'), T('Lin épais', 'Heavy linen', 'كتان سميك'), T('Fer patiné', 'Patinated iron', 'حديد معتق')] },
  { id: 'luxury', name: T('Luxe', 'Luxury', 'فاخر'), palette: ['#EDE8E1', '#CDB48A', '#8C7B6A', '#2A2522', '#F7F3EE'],
    desc: T('Marbre, lumière indirecte, matières nobles et proportions généreuses.', 'Marble, indirect light, noble materials and generous proportions.', 'رخام، إضاءة غير مباشرة، مواد نبيلة ونِسَب سخية.'),
    subs: [T('Néo-luxe', 'Neo-luxury', 'فخامة حديثة'), T('Contemporain haut de gamme', 'High-end contemporary', 'معاصر راقٍ')],
    mat: [T('Marbre veiné', 'Veined marble', 'رخام معرّق'), T('Bouclette', 'Bouclé', 'بوكليه'), T('Laiton champagne', 'Champagne brass', 'نحاس شمبانيا'), T('Bois laqué', 'Lacquered wood', 'خشب ملمع')] },
];
export const SPACES = {
  residentiel: [T('Maison', 'House', 'منزل'), T('Appartement', 'Apartment', 'شقة'), T('Studio', 'Studio', 'استوديو')],
  commercial: [T('Restaurant', 'Restaurant', 'مطعم'), T('Cafétéria', 'Café', 'مقهى'), T('Magasin', 'Shop', 'محل'), T('Supérette', 'Mini-market', 'متجر صغير'), T('Bureau', 'Office', 'مكتب'), T('Autre local', 'Other premises', 'محل آخر')],
};

/* Catégories de produits (§18) */
export const PRODUCT_CATS = {
  gros: { t: T('Gros œuvre', 'Structural materials', 'مواد البناء الكبرى'), sub: ['ciment', 'acier', 'briques', 'sable', 'gravier', 'beton', 'platre', 'etancheite', 'isolation'] },
  technique: { t: T('Lots techniques', 'Technical trades', 'الشبكات التقنية'), sub: ['plomberie', 'electricite', 'menuiserie', 'portes', 'fenetres'] },
  finition: { t: T('Finitions & aménagement', 'Finishes & interiors', 'التشطيبات والتهيئة'), sub: ['carrelage', 'peinture', 'sanitaires', 'cuisines', 'mobilier', 'luminaires', 'decoration'] },
};
export const UNITS = {
  sac50: T('sac 50 kg', '50 kg bag', 'كيس 50 كغ'), kg: T('kg', 'kg', 'كغ'), tonne: T('tonne', 'tonne', 'طن'), m3: T('m³', 'm³', 'م³'),
  piece: T('pièce', 'piece', 'قطعة'), m2: T('m²', 'm²', 'م²'), ml: T('mètre linéaire', 'linear metre', 'متر طولي'), barre12: T('barre de 12 m', '12 m bar', 'قضيب 12 م'),
  pot15: T('pot 15 L', '15 L tub', 'دلو 15 ل'), rouleau: T('rouleau', 'roll', 'لفة'), couronne: T('couronne 100 m', '100 m coil', 'لفة 100 م'), ensemble: T('ensemble', 'set', 'طقم'),
};
