// Recherche universelle : comprend les termes de besoin (plombier, ingénieur, applique murale, table…) en FR / AR / EN.
// En production, la même logique s'appuie sur la recherche plein texte PostgreSQL (voir backend/README).
import { ACTIVITIES, TRADES, PRESTATIONS, STYLES, SERVICES, PRODUCT_CATS } from './content.js';
import { WILAYAS, ZONES } from './geo.js';

export function norm(s = '') {
  return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[ً-ْـ]/g, '').replace(/[إأآا]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
    .replace(/[’'`\-_/.,;:!?()«»"]/g, ' ').replace(/\s+/g, ' ').trim();
}

const GROUPS = [
  ['plomberie', 'plombier', 'sanitaire', 'fuite', 'tuyau', 'tube', 'robinet', 'mitigeur', 'plumber', 'plumbing', 'pipe', 'سباك', 'سباكه', 'ترصيص', 'انابيب'],
  ['electricite', 'electricien', 'cable', 'prise', 'courant', 'electrician', 'electrical', 'كهربائي', 'كهرباء', 'كابل'],
  ['ingenieur', 'genie civil', 'structure', 'calcul', 'engineer', 'civil', 'مهندس', 'هندسه مدنيه'],
  ['architecte', 'architecture', 'plans', 'conception', 'architect', 'معماري', 'مخطط'],
  ['bureau d etudes', 'bet', 'etudes', 'engineering firm', 'مكتب دراسات', 'دراسات'],
  ['entreprise', 'entrepreneur', 'macon', 'maconnerie', 'gros oeuvre', 'contractor', 'builder', 'مقاول', 'مؤسسه', 'بناء'],
  ['carrelage', 'carreleur', 'faience', 'zellige', 'gres', 'tile', 'tiling', 'tiler', 'بلاط', 'زليج', 'مبلط'],
  ['peinture', 'peintre', 'enduit', 'tadelakt', 'paint', 'painter', 'دهان', 'طلاء'],
  ['menuiserie', 'menuisier', 'porte', 'fenetre', 'placard', 'carpenter', 'door', 'window', 'نجار', 'باب', 'نافذه'],
  ['applique', 'applique murale', 'lampe', 'luminaire', 'lustre', 'eclairage', 'lamp', 'light', 'wall light', 'lighting', 'مصباح', 'اناره', 'ثريا'],
  ['table', 'tables', 'dining', 'طاوله'],
  ['chaise', 'chair', 'كرسي'], ['canape', 'sofa', 'couch', 'اريكه', 'كنبه'], ['miroir', 'mirror', 'مراه'],
  ['ciment', 'cement', 'beton', 'concrete', 'اسمنت', 'خرسانه'],
  ['acier', 'fer', 'rond a beton', 'ferraillage', 'rebar', 'steel', 'حديد', 'تسليح'],
  ['brique', 'parpaing', 'brick', 'اجر', 'طوب'], ['sable', 'sand', 'رمل'], ['gravier', 'gravel', 'حصى'],
  ['etancheite', 'etancheur', 'membrane', 'waterproofing', 'عزل مائي'], ['isolation', 'isolant', 'insulation', 'عزل حراري'],
  ['decoration', 'deco', 'decorateur', 'interieur', 'interior', 'ديكور', 'تصميم داخلي'],
  ['sol', 'etude de sol', 'geotechnique', 'soil', 'تربه', 'جيوتقني'], ['geometre', 'topographie', 'bornage', 'surveyor', 'مساح', 'طوبوغرافي'],
  ['cuisine', 'kitchen', 'مطبخ'], ['salle de bain', 'sdb', 'bathroom', 'lavabo', 'vasque', 'basin', 'حمام', 'حوض'],
];
const SERVICE_WORDS = {
  construction: ['construire', 'construction', 'maison', 'villa', 'terrain', 'permis', 'build', 'house', 'plot', 'permit', 'بناء', 'منزل', 'بيت', 'فيلا', 'ارض', 'رخصه'],
  renovation: ['renover', 'renovation', 'travaux', 'refaire', 'renovate', 'refurbish', 'ترميم', 'تجديد'],
  decoration: ['decoration', 'deco', 'style', 'amenagement', 'ambiance', 'decor', 'interior', 'ديكور', 'تهيئه'],
  promotion: ['promotion', 'promoteur', 'appartement', 'logement', 'residence', 'f2', 'f3', 'f4', 'f5', 'apartment', 'developer', 'flat', 'شقه', 'ترقيه', 'مرقي', 'سكن', 'اقامه'],
};

const all = (o) => (o && typeof o === 'object' ? [o.fr, o.en, o.ar].join(' ') : o || '');

function expand(q) {
  const nq = norm(q); if (!nq) return [];
  const toks = new Set(nq.split(' ').filter((t) => t.length > 1 || /\d/.test(t)));
  toks.add(nq);
  for (const g of GROUPS) if (g.some((w) => nq.includes(w) || [...toks].some((t) => t.length > 2 && w.startsWith(t)))) g.forEach((w) => toks.add(w));
  return [...toks];
}
function score(text, name, terms, raw) {
  const t = norm(text), n = norm(name);
  let s = 0;
  if (raw && n.includes(raw)) s += 12;
  for (const k of terms) { if (k.length < 2) continue; if (n.includes(k)) s += 4; else if (t.includes(k)) s += 1.5; }
  return s;
}

const placeText = (o) => { const w = WILAYAS.find((x) => x.code === o.wilaya); const z = ZONES.find((x) => x.id === o.zone); return [w?.fr, w?.ar, z?.fr, z?.ar].join(' '); };

export function search(db, q, { visibleBiz }) {
  const terms = expand(q); const raw = norm(q);
  const res = { products: [], stores: [], pros: [], posts: [], promotions: [], services: [], styles: [], q };
  if (!terms.length) return res;
  const bizById = Object.fromEntries(db.businesses.map((b) => [b.id, b]));
  for (const b of db.businesses) {
    if (!visibleBiz(b)) continue;
    const text = [b.name, all(ACTIVITIES[b.activity]), all(TRADES[b.trade]), ...(b.prestations || []).map((p) => all(PRESTATIONS[p])), all(b.description), ...(b.services || []).map(all), ...(b.specialties || []).map(all), placeText(b)].join(' ');
    const s = score(text, b.name + ' ' + all(TRADES[b.trade]) + ' ' + all(ACTIVITIES[b.activity]), terms, raw);
    if (s > 0) (b.activity === 'magasin' ? res.stores : b.activity === 'promoteur' ? res.pros : res.pros).push({ item: b, s });
  }
  for (const p of db.products) {
    const st = bizById[p.storeId]; if (!st || !visibleBiz(st)) continue;
    const text = [all(p.name), (p.tags || []).join(' '), p.sub, all(PRODUCT_CATS[p.cat]?.t), st.name, placeText(st)].join(' ');
    const s = score(text, all(p.name) + ' ' + (p.tags || []).join(' '), terms, raw);
    if (s > 0) res.products.push({ item: p, s });
  }
  for (const p of db.posts) {
    if (p.status !== 'approved') continue; const b = bizById[p.bizId]; if (!b || !visibleBiz(b)) continue;
    const s = score([all(p.title), all(p.text), b.name, p.service, p.style].join(' '), all(p.title), terms, raw);
    if (s > 0) res.posts.push({ item: p, s });
  }
  for (const p of db.promotions) {
    const b = bizById[p.bizId]; if (!b || !visibleBiz(b)) continue;
    const s = score([p.name, b.name, placeText(p), p.units.map((u) => u.type).join(' '), 'promotion appartement logement شقه'].join(' '), p.name + ' ' + placeText(p), terms, raw);
    if (s > 1.5) res.promotions.push({ item: p, s });
  }
  for (const sv of SERVICES) {
    const w = SERVICE_WORDS[sv.id];
    const s = score([all(sv.title), all(sv.sub), w.join(' ')].join(' '), all(sv.title), terms, raw);
    if (s > 0) res.services.push({ item: sv, s });
  }
  for (const st of STYLES) {
    const s = score([all(st.name), all(st.desc), ...st.subs.map(all), ...st.mat.map(all)].join(' '), all(st.name), terms, raw);
    if (s > 0) res.styles.push({ item: st, s });
  }
  for (const k of Object.keys(res)) if (Array.isArray(res[k])) res[k] = res[k].sort((a, b) => b.s - a.s).map((x) => x.item);
  return res;
}
