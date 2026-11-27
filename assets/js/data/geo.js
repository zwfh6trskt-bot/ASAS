// Référentiel géographique — 69 wilayas (loi modifiant la loi 84-09, JO n°25/2026) et zones de démonstration géolocalisées.
// Les coordonnées sont approximatives : la proximité est calculée à vol d'oiseau, jamais affirmée arbitrairement.
import { getLang } from '../core/i18n.js';

const W = `01|Adrar|أدرار;02|Chlef|الشلف;03|Laghouat|الأغواط;04|Oum El Bouaghi|أم البواقي;05|Batna|باتنة;06|Béjaïa|بجاية;07|Biskra|بسكرة;08|Béchar|بشار;09|Blida|البليدة;10|Bouira|البويرة;11|Tamanrasset|تمنراست;12|Tébessa|تبسة;13|Tlemcen|تلمسان;14|Tiaret|تيارت;15|Tizi Ouzou|تيزي وزو;16|Alger|الجزائر;17|Djelfa|الجلفة;18|Jijel|جيجل;19|Sétif|سطيف;20|Saïda|سعيدة;21|Skikda|سكيكدة;22|Sidi Bel Abbès|سيدي بلعباس;23|Annaba|عنابة;24|Guelma|قالمة;25|Constantine|قسنطينة;26|Médéa|المدية;27|Mostaganem|مستغانم;28|M'Sila|المسيلة;29|Mascara|معسكر;30|Ouargla|ورقلة;31|Oran|وهران;32|El Bayadh|البيض;33|Illizi|إليزي;34|Bordj Bou Arréridj|برج بوعريريج;35|Boumerdès|بومرداس;36|El Tarf|الطارف;37|Tindouf|تندوف;38|Tissemsilt|تيسمسيلت;39|El Oued|الوادي;40|Khenchela|خنشلة;41|Souk Ahras|سوق أهراس;42|Tipaza|تيبازة;43|Mila|ميلة;44|Aïn Defla|عين الدفلى;45|Naâma|النعامة;46|Aïn Témouchent|عين تموشنت;47|Ghardaïa|غرداية;48|Relizane|غليزان;49|Timimoun|تيميمون;50|Bordj Badji Mokhtar|برج باجي مختار;51|Ouled Djellal|أولاد جلال;52|Béni Abbès|بني عباس;53|In Salah|عين صالح;54|In Guezzam|عين قزام;55|Touggourt|تقرت;56|Djanet|جانت;57|El M'Ghair|المغير;58|El Meniaa|المنيعة;59|Aflou|آفلو;60|Barika|بريكة;61|El Kantara|القنطرة;62|Bir El Ater|بئر العاتر;63|El Aricha|العريشة;64|Ksar Chellala|قصر الشلالة;65|Aïn Oussera|عين وسارة;66|Messaad|مسعد;67|Ksar El Boukhari|قصر البخاري;68|Bou Saâda|بوسعادة;69|El Abiodh Sidi Cheikh|الأبيض سيدي الشيخ`;

export const WILAYAS = W.split(';').map((r) => { const [code, fr, ar] = r.split('|'); return { code, fr, ar }; });
export const wilayaName = (code) => { const w = WILAYAS.find((x) => x.code === code); return w ? (getLang() === 'ar' ? w.ar : w.fr) : ''; };

// id|wilaya|nom FR|nom AR|lat|lng|type (c = commune, q = quartier)|commune de rattachement
const Z = `alger-centre|16|Alger-Centre|الجزائر الوسطى|36.7737|3.0588|c
sidi-mhamed|16|Sidi M'Hamed|سيدي امحمد|36.7640|3.0560|c
belouizdad|16|Belouizdad (Belcourt)|بلوزداد|36.7550|3.0700|c
ruisseau|16|Le Ruisseau|العناصر|36.7470|3.0790|q|belouizdad
hussein-dey|16|Hussein Dey|حسين داي|36.7440|3.0960|c
kouba|16|Kouba|القبة|36.7280|3.0850|c
el-madania|16|El Madania|المدنية|36.7430|3.0640|c
el-mouradia|16|El Mouradia|المرادية|36.7510|3.0470|c
hydra|16|Hydra|حيدرة|36.7440|3.0300|c
bir-mourad-rais|16|Bir Mourad Raïs|بئر مراد رايس|36.7360|3.0480|c
ben-aknoun|16|Ben Aknoun|بن عكنون|36.7560|3.0120|c
el-biar|16|El Biar|الأبيار|36.7680|3.0290|c
dely-ibrahim|16|Dely Ibrahim|دالي إبراهيم|36.7550|2.9830|c
cheraga|16|Chéraga|الشراقة|36.7670|2.9590|c
ouled-fayet|16|Ouled Fayet|أولاد فايت|36.7330|2.9500|c
draria|16|Draria|الدرارية|36.7160|2.9970|c
saoula|16|Saoula|السحاولة|36.7010|3.0210|c
birkhadem|16|Birkhadem|بئر خادم|36.7140|3.0500|c
gue-de-constantine|16|Gué de Constantine|جسر قسنطينة|36.7000|3.0900|c
el-harrach|16|El Harrach|الحراش|36.7200|3.1350|c
mohammadia|16|Mohammadia|المحمدية|36.7370|3.1440|c
oued-smar|16|Oued Smar|وادي السمار|36.7100|3.1650|c
bab-ezzouar|16|Bab Ezzouar|باب الزوار|36.7210|3.1830|c
dar-el-beida|16|Dar El Beïda|الدار البيضاء|36.7130|3.2120|c
bordj-el-kiffan|16|Bordj El Kiffan|برج الكيفان|36.7490|3.1930|c
baba-hassen|16|Baba Hassen|بابا حسن|36.6950|2.9740|c
staoueli|16|Staouéli|سطاوالي|36.7570|2.8840|c
zeralda|16|Zéralda|زرالدة|36.7110|2.8420|c
sidi-abdellah|16|Sidi Abdellah|سيدي عبد الله|36.6930|2.8900|q|mahelma
bab-el-oued|16|Bab El Oued|باب الوادي|36.7900|3.0500|c
baraki|16|Baraki|براقي|36.6680|3.0960|c
rouiba|16|Rouïba|الرويبة|36.7380|3.2810|c
blida|09|Blida|البليدة|36.4700|2.8300|c
ouled-yaich|09|Ouled Yaïch|أولاد يعيش|36.5010|2.8640|c
boufarik|09|Boufarik|بوفاريك|36.5750|2.9110|c
oran|31|Oran|وهران|35.6970|-0.6330|c
bir-el-djir|31|Bir El Djir|بئر الجير|35.7200|-0.5450|c
es-senia|31|Es Sénia|السانية|35.6480|-0.6230|c
ain-el-turck|31|Aïn El Turck|عين الترك|35.7430|-0.7670|c
constantine|25|Constantine|قسنطينة|36.3650|6.6150|c
ali-mendjeli|25|Ali Mendjeli|علي منجلي|36.2500|6.5750|q|el-khroub
el-khroub|25|El Khroub|الخروب|36.2630|6.6930|c
tipaza|42|Tipaza|تيبازة|36.5890|2.4470|c
kolea|42|Koléa|القليعة|36.6380|2.7690|c
boumerdes|35|Boumerdès|بومرداس|36.7600|3.4770|c
boudouaou|35|Boudouaou|بودواو|36.7300|3.4100|c
setif|19|Sétif|سطيف|36.1900|5.4100|c
annaba|23|Annaba|عنابة|36.9000|7.7600|c
bejaia|06|Béjaïa|بجاية|36.7500|5.0600|c
tizi-ouzou|15|Tizi Ouzou|تيزي وزو|36.7110|4.0460|c`;

export const ZONES = Z.split('\n').map((r) => { const [id, w, fr, ar, lat, lng, kind] = r.split('|'); return { id, wilaya: w, fr, ar, lat: +lat, lng: +lng, kind }; });
export const zone = (id) => ZONES.find((z) => z.id === id);
export const zoneName = (id) => { const z = zone(id); return z ? (getLang() === 'ar' ? z.ar : z.fr) : ''; };

export function km(a, b) {
  const R = 6371, r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
// Zones proches d'une zone, dans la même wilaya ou limitrophes, triées par distance.
export function nearby(id, radius = 8) {
  const o = zone(id); if (!o) return [];
  return ZONES.filter((z) => z.id !== id && km(o, z) <= radius).map((z) => ({ ...z, d: km(o, z) })).sort((a, b) => a.d - b.d);
}
