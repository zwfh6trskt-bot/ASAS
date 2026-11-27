// Illustrations originales ASAS générées en SVG (aucune image tierce).
// Elles sont toujours signalées « Illustration » lorsqu'elles représentent un bien ou un produit.
import { L } from '../core/i18n.js';

const rng = (seed) => { let s = (typeof seed === 'string' ? [...seed].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) : seed) % 2147483647; if (s <= 0) s += 2147483646; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
let gid = 0;

/* ---------- Façades de promotions immobilières ---------- */
const SKIES = [
  ['#E9DCCB', '#F7F1E9'], ['#D9E0E3', '#F4EFE8'], ['#EAD3C1', '#F6ECE2'], ['#DCD8CF', '#F3EEE6'],
];
const FACADES = [
  ['#F3EDE4', '#DCD1C2', '#C9BBA8'], ['#E8DCCB', '#CDBDA6', '#B7A58C'], ['#F6F3EE', '#E0D9CE', '#C8BEB0'], ['#D8C7B1', '#BFAC93', '#A69279'],
];
export function building(seed = 1, { label = true } = {}) {
  const r = rng(seed); const id = 'b' + (++gid);
  const sky = SKIES[Math.floor(r() * SKIES.length)], fa = FACADES[Math.floor(r() * FACADES.length)];
  const floors = 5 + Math.floor(r() * 6), fh = 22, cols = 4 + Math.floor(r() * 3);
  const bw = 150 + cols * 16, bx = 200 - bw / 2 + (r() - .5) * 30, top = 268 - floors * fh, depth = 26 + r() * 18;
  const balc = r() > .35, set = r() > .5;
  let w = '';
  const cw = (bw - 24) / cols;
  for (let f = 0; f < floors; f++) {
    const y = top + f * fh;
    for (let c = 0; c < cols; c++) {
      const x = bx + 12 + c * cw;
      const ww = cw - (balc && c % 2 === 0 ? 6 : 10);
      w += `<rect x="${x + 3}" y="${y + 5}" width="${ww}" height="${fh - 8}" rx="1" fill="url(#g${id})"/>`;
      if (balc && c % 2 === 0) w += `<rect x="${x}" y="${y + fh - 3}" width="${ww + 6}" height="2.5" fill="${fa[1]}"/><rect x="${x + 1}" y="${y + fh - 10}" width="${ww + 4}" height="7" fill="rgba(255,255,255,.45)" stroke="rgba(255,255,255,.8)" stroke-width=".6"/>`;
    }
    w += `<rect x="${bx}" y="${y + fh - 1}" width="${bw}" height="1.4" fill="${fa[1]}" opacity=".7"/>`;
  }
  const tree = (x, s, dark) => `<g transform="translate(${x} ${268}) scale(${s})" fill="${dark}"><rect x="-1.5" y="-30" width="3" height="30" fill="#6B5B47"/><circle cx="0" cy="-42" r="14"/><circle cx="-10" cy="-34" r="10"/><circle cx="10" cy="-35" r="11"/><circle cx="2" cy="-54" r="10" opacity=".9"/></g>`;
  const cyp = (x, s) => `<g transform="translate(${x} 268) scale(${s})"><path d="M0-78C8-60 9-20 6 0H-6C-9-20-8-60 0-78z" fill="#5F684B"/></g>`;
  return `<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${L('Illustration architecturale', 'Architectural illustration', 'رسم معماري توضيحي')}">
<defs><linearGradient id="s${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient>
<linearGradient id="g${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5C6468"/><stop offset=".55" stop-color="#3C4347"/><stop offset="1" stop-color="#7D8689"/></linearGradient>
<linearGradient id="f${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${fa[0]}"/><stop offset="1" stop-color="${fa[1]}"/></linearGradient></defs>
<rect width="400" height="300" fill="url(#s${id})"/>
<circle cx="${300 + r() * 50}" cy="${60 + r() * 30}" r="46" fill="#fff" opacity=".35"/>
<path d="M0 268h400v32H0z" fill="#E2D5C3"/><path d="M0 268h400" stroke="#CDBEAA" stroke-width="1"/>
<polygon points="${bx + bw},${top} ${bx + bw + depth},${top - 10} ${bx + bw + depth},${258} ${bx + bw},268" fill="${fa[2]}"/>
<rect x="${bx}" y="${top}" width="${bw}" height="${268 - top}" fill="url(#f${id})"/>
${set ? `<rect x="${bx + 20}" y="${top - 18}" width="${bw - 60}" height="18" fill="${fa[0]}"/><rect x="${bx + 28}" y="${top - 13}" width="${bw - 76}" height="10" fill="url(#g${id})" opacity=".8"/>` : ''}
<rect x="${bx - 4}" y="${top - 3}" width="${bw + 8}" height="4" fill="${fa[1]}"/>
${w}
<rect x="${bx + bw / 2 - 16}" y="250" width="32" height="18" fill="url(#g${id})"/>
<ellipse cx="${bx + bw / 2 + depth / 2}" cy="271" rx="${bw / 1.6}" ry="4" fill="#000" opacity=".06"/>
${tree(bx - 26, .95 + r() * .2, '#7A7F5C')}${tree(bx + bw + depth + 22, .8 + r() * .2, '#6E744F')}${r() > .5 ? cyp(bx - 52, .9) : ''}${r() > .5 ? cyp(bx + bw + depth + 50, .8) : ''}
</svg>`;
}

/* ---------- Produits (nature morte studio) ---------- */
const BG = { warm: ['#EFE6DA', '#E3D6C5'], stone: ['#ECE8E2', '#DAD3C9'], sand: ['#F1E8DC', '#E6D6C1'] };
const shapes = {
  cement: `<path d="M70 62h60l8 92H62z" fill="#D8D2C8"/><path d="M70 62h60l2 16H68z" fill="#C9C1B4"/><rect x="72" y="96" width="56" height="26" fill="#2D3430"/><text x="100" y="113" font-size="11" text-anchor="middle" fill="#F2ECE3" font-family="Manrope,sans-serif" font-weight="700">50 kg</text><path d="M62 154h76" stroke="#B9AFA1" stroke-width="2"/>`,
  rebar: `${[0, 1, 2, 3, 4, 5].map((i) => `<path d="M${46 + i * 3} ${150 - i * 6}L${150 + i * 3} ${70 - i * 6}" stroke="${i % 2 ? '#6F5A4A' : '#5A4637'}" stroke-width="5" stroke-linecap="round" stroke-dasharray="2 2.4"/>`).join('')}<path d="M86 128l14 14M104 108l14 14" stroke="#3A3A36" stroke-width="2"/>`,
  brick: `${[[54, 118], [100, 118], [77, 92]].map(([x, y]) => `<rect x="${x}" y="${y}" width="46" height="26" rx="2" fill="#C37A57"/><rect x="${x}" y="${y}" width="46" height="5" fill="#D79473"/>${[0, 1, 2].map((k) => `<rect x="${x + 7 + k * 12}" y="${y + 10}" width="7" height="10" rx="1" fill="#8E4F35"/>`).join('')}`).join('')}`,
  sand: `<path d="M40 150c14-44 36-66 60-66s46 22 60 66z" fill="#D9B98C"/><path d="M58 150c10-28 26-44 42-44" stroke="#E7CDA6" stroke-width="5" fill="none" stroke-linecap="round"/>`,
  gravel: `${Array.from({ length: 34 }, (_, i) => { const a = (i * 137.5) % 360, d = 6 + (i % 7) * 7; return `<ellipse cx="${100 + Math.cos(a) * d * 1.4}" cy="${132 - Math.abs(Math.sin(a)) * d * .7}" rx="7" ry="5" fill="${['#A8A199', '#8E877E', '#BFB8AE'][i % 3]}"/>`; }).join('')}`,
  concrete: `<rect x="58" y="76" width="84" height="70" rx="3" fill="#B9B4AC"/><path d="M58 76l14-12h84l-14 12z" fill="#CFCAC2"/><path d="M142 76l14-12v70l-14 12z" fill="#A49E95"/>${[0, 1, 2, 3, 4].map((i) => `<circle cx="${68 + i * 16}" cy="${100 + (i % 2) * 18}" r="2" fill="#9A948B"/>`).join('')}`,
  plaster: `<path d="M68 60h64l6 94H62z" fill="#F2EEE8"/><path d="M68 60h64l1 14H67z" fill="#E4DED5"/><rect x="74" y="98" width="52" height="16" fill="#B08A57"/>`,
  membrane: `<ellipse cx="72" cy="110" rx="18" ry="38" fill="#3B3E3B"/><rect x="72" y="72" width="64" height="76" fill="#2E312E"/><ellipse cx="136" cy="110" rx="18" ry="38" fill="#4A4E4A"/><ellipse cx="136" cy="110" rx="6" ry="13" fill="#2A2C2A"/>`,
  insulation: `${[0, 1, 2, 3].map((i) => `<rect x="58" y="${124 - i * 18}" width="86" height="16" rx="2" fill="${i % 2 ? '#E9D27A' : '#F0DD8E'}"/>`).join('')}`,
  pipe: `${[0, 1, 2].map((i) => `<rect x="${44 + i * 6}" y="${80 + i * 20}" width="112" height="14" rx="7" fill="${['#E9E6E1', '#D9D5CE', '#F4F2EE'][i]}"/><ellipse cx="${156 + i * 6}" cy="${87 + i * 20}" rx="4" ry="7" fill="#BDB7AE"/>`).join('')}`,
  cable: `<circle cx="100" cy="110" r="38" fill="none" stroke="#2E3330" stroke-width="10"/><circle cx="100" cy="110" r="24" fill="none" stroke="#2E3330" stroke-width="10"/><path d="M138 110c10 0 16 10 24 26" stroke="#2E3330" stroke-width="5" fill="none" stroke-linecap="round"/>`,
  door: `<rect x="70" y="40" width="60" height="114" rx="2" fill="#9A7350"/><rect x="78" y="50" width="44" height="40" rx="1" fill="#8A6545"/><rect x="78" y="98" width="44" height="46" rx="1" fill="#8A6545"/><circle cx="121" cy="96" r="3" fill="#D9C3A1"/>`,
  window: `<rect x="58" y="52" width="84" height="96" rx="3" fill="#F4F1EC"/><rect x="66" y="60" width="32" height="80" fill="#9DB3BC"/><rect x="102" y="60" width="32" height="80" fill="#AFC2CA"/><path d="M70 66l16 30" stroke="#fff" stroke-width="3" opacity=".6"/>`,
  tile: `<g transform="rotate(-12 100 110)">${[0, 1, 2, 3].map((i) => `<rect x="${52 + (i % 2) * 50}" y="${62 + Math.floor(i / 2) * 50}" width="48" height="48" rx="2" fill="${i % 3 ? '#E8E2D8' : '#D6CDBE'}"/><path d="M${52 + (i % 2) * 50} ${86 + Math.floor(i / 2) * 50}h48M${76 + (i % 2) * 50} ${62 + Math.floor(i / 2) * 50}v48" stroke="#C3B8A6" stroke-width="1"/>`).join('')}</g>`,
  paint: `<path d="M66 84h68l-6 66H72z" fill="#F2EEE7"/><ellipse cx="100" cy="84" rx="34" ry="8" fill="#E5DED3"/><ellipse cx="100" cy="84" rx="28" ry="5" fill="#C9A98A"/><rect x="74" y="104" width="52" height="22" fill="#B98F6B"/><path d="M66 84c0-22 68-22 68 0" stroke="#8C847A" stroke-width="2" fill="none"/>`,
  basin: `<path d="M50 96h100c0 30-22 46-50 46s-50-16-50-46z" fill="#F7F5F1"/><ellipse cx="100" cy="96" rx="50" ry="10" fill="#E9E5DE"/><path d="M100 66v18c0 4 6 4 6 0" stroke="#B9B2A7" stroke-width="5" fill="none" stroke-linecap="round"/>`,
  faucet: `<path d="M84 150V96c0-24 34-24 34 0v6" stroke="#B7B0A6" stroke-width="10" fill="none" stroke-linecap="round"/><rect x="70" y="146" width="28" height="8" rx="3" fill="#A8A197"/><path d="M84 112h-18" stroke="#B7B0A6" stroke-width="7" stroke-linecap="round"/>`,
  kitchen: `<rect x="42" y="90" width="116" height="58" rx="2" fill="#EDE7DE"/><rect x="38" y="84" width="124" height="7" fill="#3A3C39"/>${[0, 1, 2].map((i) => `<rect x="${46 + i * 38}" y="96" width="34" height="48" rx="1.5" fill="#E2DACE"/><rect x="${58 + i * 38}" y="100" width="10" height="2" rx="1" fill="#9A8C7C"/>`).join('')}<rect x="60" y="48" width="80" height="26" rx="2" fill="#E2DACE"/>`,
  sofa: `<rect x="40" y="92" width="120" height="40" rx="14" fill="#E4DACB"/><rect x="50" y="78" width="100" height="30" rx="12" fill="#EDE5D8"/><rect x="34" y="98" width="22" height="38" rx="10" fill="#DCD0BF"/><rect x="144" y="98" width="22" height="38" rx="10" fill="#DCD0BF"/><path d="M52 136v8M148 136v8" stroke="#8C7A66" stroke-width="4" stroke-linecap="round"/>`,
  table: `<ellipse cx="100" cy="96" rx="58" ry="14" fill="#B58E68"/><path d="M42 96v4c0 8 26 14 58 14s58-6 58-14v-4" fill="#9C7656"/><path d="M84 112l-8 40M116 112l8 40" stroke="#7E5E44" stroke-width="5" stroke-linecap="round"/>`,
  lamp: `<rect x="92" y="62" width="16" height="30" rx="3" fill="#B08A57"/><path d="M100 92v14" stroke="#B08A57" stroke-width="3"/><path d="M76 106h48l-8 30H84z" fill="#F4EEE3"/><ellipse cx="100" cy="136" rx="16" ry="3" fill="#FFF6E2"/><path d="M84 140l-18 22M116 140l18 22" stroke="#FCEFD2" stroke-width="14" opacity=".35" stroke-linecap="round"/>`,
  chair: `<path d="M74 60h52v52H74z" fill="#C9A47E"/><rect x="70" y="110" width="60" height="12" rx="3" fill="#B48E68"/><path d="M76 122l-4 32M124 122l4 32M86 122v26M114 122v26" stroke="#8C6B4C" stroke-width="4" stroke-linecap="round"/>`,
  mirror: `<path d="M70 150V84a30 30 0 0 1 60 0v66z" fill="#C9B79C"/><path d="M76 146V86a24 24 0 0 1 48 0v60z" fill="#DDE3E3"/><path d="M84 96l14-14" stroke="#fff" stroke-width="4" opacity=".7" stroke-linecap="round"/>`,
  vase: `<path d="M86 60h28c0 14 18 26 18 52 0 22-14 38-32 38s-32-16-32-38c0-26 18-38 18-52z" fill="#C98A66"/><path d="M100 60c-4-18-14-26-24-30M100 60c6-20 18-30 30-32" stroke="#6E744F" stroke-width="3" fill="none"/>`,
};
export const PRODUCT_KINDS = Object.keys(shapes);
export function product(kind = 'tile', tone = 'warm') {
  const id = 'p' + (++gid), bg = BG[tone] || BG.warm;
  return `<svg viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${L('Illustration du produit', 'Product illustration', 'رسم توضيحي للمنتج')}">
<defs><radialGradient id="${id}" cx="50%" cy="38%" r="75%"><stop offset="0" stop-color="${bg[0]}"/><stop offset="1" stop-color="${bg[1]}"/></radialGradient></defs>
<rect width="200" height="200" fill="url(#${id})"/><ellipse cx="100" cy="158" rx="62" ry="7" fill="#5A4A38" opacity=".10"/>${shapes[kind] || shapes.tile}</svg>`;
}

/* ---------- Plans indicatifs d'appartements ---------- */
const PLANS = {
  F2: [[0, 0, 55, 60, 'sejour'], [55, 0, 45, 50, 'ch1'], [55, 50, 25, 50, 'sdb'], [0, 60, 55, 40, 'cuisine'], [80, 50, 20, 50, 'entree']],
  F3: [[0, 0, 50, 55, 'sejour'], [50, 0, 50, 40, 'ch1'], [50, 40, 50, 30, 'ch2'], [0, 55, 35, 45, 'cuisine'], [35, 55, 30, 45, 'entree'], [65, 70, 35, 30, 'sdb']],
  F4: [[0, 0, 45, 55, 'sejour'], [45, 0, 30, 45, 'ch1'], [75, 0, 25, 45, 'ch2'], [45, 45, 55, 30, 'ch3'], [0, 55, 30, 45, 'cuisine'], [30, 55, 40, 45, 'entree'], [70, 75, 30, 25, 'sdb']],
  F5: [[0, 0, 40, 50, 'sejour'], [40, 0, 30, 40, 'ch1'], [70, 0, 30, 40, 'ch2'], [40, 40, 30, 30, 'ch3'], [70, 40, 30, 30, 'ch4'], [0, 50, 30, 50, 'cuisine'], [30, 70, 40, 30, 'entree'], [70, 70, 30, 30, 'sdb']],
};
const ROOM = { sejour: () => L('Séjour', 'Living', 'صالون'), ch1: () => L('Ch. 1', 'Bed 1', 'غرفة 1'), ch2: () => L('Ch. 2', 'Bed 2', 'غرفة 2'), ch3: () => L('Ch. 3', 'Bed 3', 'غرفة 3'), ch4: () => L('Ch. 4', 'Bed 4', 'غرفة 4'), cuisine: () => L('Cuisine', 'Kitchen', 'مطبخ'), sdb: () => L('SdB', 'Bath', 'حمام'), entree: () => L('Hall', 'Hall', 'مدخل') };
export function plan(type = 'F3') {
  const rooms = PLANS[type] || PLANS.F3; const S = 3.2, o = 12;
  const tones = ['#F3ECE2', '#EDE3D6', '#F6F1EA', '#E8DDCF'];
  return `<svg viewBox="0 0 ${100 * S + o * 2} ${100 * S + o * 2}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${L('Plan indicatif', 'Indicative plan', 'مخطط توضيحي')} ${type}">
<rect width="100%" height="100%" fill="#FBF8F3"/>
${rooms.map(([x, y, w, h, k], i) => `<rect x="${o + x * S}" y="${o + y * S}" width="${w * S}" height="${h * S}" fill="${tones[i % 4]}" stroke="#2E3430" stroke-width="2.2"/><text x="${o + (x + w / 2) * S}" y="${o + (y + h / 2) * S + 4}" text-anchor="middle" font-size="${w < 30 ? 10 : 12}" font-family="Manrope,'IBM Plex Sans Arabic',sans-serif" fill="#575049">${ROOM[k]()}</text>`).join('')}
<rect x="${o}" y="${o}" width="${100 * S}" height="${100 * S}" fill="none" stroke="#232A25" stroke-width="5"/>
<path d="M${o + 40 * S} ${o + 100 * S}h${12 * S}" stroke="#FBF8F3" stroke-width="6"/><path d="M${o + 40 * S} ${o + 100 * S}a${12 * S} ${12 * S} 0 0 1 ${12 * S} ${-12 * S}" fill="none" stroke="#9A8C7C" stroke-width="1.2"/>
</svg>`;
}

/* ---------- Avatar par défaut (monogramme élégant) ---------- */
export function initials(name = '') {
  const p = String(name).replace(/\(.*?\)/g, '').trim().split(/\s+/).filter(Boolean);
  return ((p[0]?.[0] || '') + (p[1]?.[0] || '')).toUpperCase() || '·';
}
export const avatarSvg = (name) => `<svg viewBox="0 0 64 64" aria-hidden="true"><text x="32" y="38.5" text-anchor="middle" font-size="19" font-weight="500" letter-spacing="1" font-family="Manrope,'IBM Plex Sans Arabic',sans-serif" fill="#3A3F3A">${initials(name).replace(/[<&>]/g, '')}</text></svg>`;
export const userGlyph = () => `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="25" r="10" fill="#C9B9A4"/><path d="M12 56c3-11 11-17 20-17s17 6 20 17" fill="#C9B9A4"/></svg>`;
