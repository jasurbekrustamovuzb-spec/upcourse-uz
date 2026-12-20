/* Kurs bannerlari: ko‘zni charchatmaydigan, yumshoq rangli tayyor rasmlar (SVG, internet kerak emas).
   Tanlangan banner `course_programs.accent` ustunida `img:<kalit>` ko‘rinishida saqlanadi. */
const W = '#fff';
const wrap = (c1, c2, body, wide = false) => {
  const w = wide ? 1280 : 640;
  const art = wide ? `<g transform='translate(560 0)'>${body}</g><circle cx='260' cy='250' r='170' fill='${W}' opacity='.06'/><circle cx='760' cy='20' r='90' fill='${W}' opacity='.05'/>` : body;
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${w} 240' preserveAspectRatio='xMidYMid slice'>`
    + `<defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='#131F47'/><stop offset='.55' stop-color='#2B3670'/><stop offset='1' stop-color='#F0705A'/></linearGradient></defs>`
    + `<rect width='${w}' height='240' fill='url(#g)'/>`
    + `<circle cx='${w - 80}' cy='-10' r='130' fill='${W}' opacity='.07'/><circle cx='70' cy='260' r='110' fill='${W}' opacity='.06'/>${art}</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg).replace(/'/g, '%27')}`;
};
const o = (v) => `fill='${W}' opacity='${v}'`;

const SCENES = {
  it: ['IT va dasturlash', '#2F3E5C', '#4C6C9C', `
    <rect x='330' y='46' width='210' height='132' rx='12' ${o(0.92)}/><rect x='344' y='60' width='182' height='104' rx='6' fill='#27324D'/>
    <path d='M372 92l-16 18 16 18' stroke='#7FD1C0' stroke-width='6' fill='none' stroke-linecap='round' stroke-linejoin='round'/>
    <path d='M498 92l16 18-16 18' stroke='#7FD1C0' stroke-width='6' fill='none' stroke-linecap='round' stroke-linejoin='round'/>
    <path d='M446 84l-14 52' stroke='#F2C879' stroke-width='6' stroke-linecap='round'/>
    <path d='M310 188h250l-16 16H326z' ${o(0.85)}/>
    <rect x='96' y='64' width='70' height='10' rx='5' ${o(0.35)}/><rect x='96' y='88' width='110' height='10' rx='5' ${o(0.25)}/><rect x='96' y='112' width='54' height='10' rx='5' ${o(0.3)}/>`],
  tech: ['Texnologiya', '#2E4C55', '#58868F', `
    <rect x='380' y='62' width='116' height='116' rx='14' ${o(0.9)}/><rect x='408' y='90' width='60' height='60' rx='8' fill='#3B6670'/>
    <g stroke='${W}' stroke-width='6' stroke-linecap='round' opacity='.7'><path d='M400 62v-24M438 62v-24M476 62v-24M400 178v24M438 178v24M476 178v24M380 100h-26M380 138h-26M496 100h26M496 138h26'/></g>
    <circle cx='438' cy='120' r='9' fill='#F2C879'/><circle cx='150' cy='90' r='8' ${o(0.4)}/><circle cx='210' cy='150' r='6' ${o(0.3)}/><path d='M150 90h60v60' stroke='${W}' stroke-width='3' fill='none' opacity='.35'/>`],
  psy: ['Psixologiya', '#59507C', '#8A82AE', `
    <circle cx='430' cy='112' r='66' ${o(0.9)}/><rect x='404' y='160' width='52' height='44' rx='8' ${o(0.9)}/>
    <path d='M404 98c0-16 14-26 28-22 10-12 30-4 28 12 14 4 12 24-4 26-6 12-24 12-30 2-14 0-26-8-22-18z' fill='#8A82AE' opacity='.75'/>
    <path d='M430 82v44' stroke='${W}' stroke-width='4' opacity='.8'/><circle cx='250' cy='80' r='26' ${o(0.2)}/><path d='M240 80l8 9 14-17' stroke='${W}' stroke-width='6' fill='none' stroke-linecap='round' stroke-linejoin='round' opacity='.7'/>
    <rect x='170' y='140' width='90' height='38' rx='19' ${o(0.22)}/>`],
  ped: ['Pedagogika', '#3F6B5C', '#6A9A87', `
    <rect x='300' y='46' width='250' height='140' rx='10' fill='#2D4A40'/><rect x='300' y='46' width='250' height='140' rx='10' fill='none' stroke='#C9A87A' stroke-width='8'/>
    <g stroke='${W}' stroke-width='5' stroke-linecap='round' opacity='.85'><path d='M326 84h120M326 112h80'/><path d='M470 100l14 14 26-30'/></g>
    <path d='M300 186h250' stroke='#C9A87A' stroke-width='8'/><rect x='326' y='174' width='40' height='10' rx='3' ${o(0.9)}/>
    <circle cx='160' cy='120' r='34' fill='#E7B2A3' opacity='.9'/><path d='M158 86c4-14 14-18 24-16' stroke='#7A9A4F' stroke-width='6' fill='none' stroke-linecap='round'/>`],
  eco: ['Iqtisod va statistika', '#34587A', '#6B96B8', `
    <rect x='340' y='116' width='34' height='70' rx='6' ${o(0.9)}/><rect x='386' y='92' width='34' height='94' rx='6' ${o(0.9)}/>
    <rect x='432' y='64' width='34' height='122' rx='6' ${o(0.9)}/><rect x='478' y='40' width='34' height='146' rx='6' fill='#F2C879'/>
    <path d='M330 150l56-36 46-30 82-46' stroke='${W}' stroke-width='5' fill='none' stroke-linecap='round' stroke-linejoin='round' opacity='.65'/>
    <circle cx='170' cy='96' r='30' fill='#F2C879' opacity='.9'/><circle cx='170' cy='96' r='20' fill='none' stroke='#fff' stroke-width='3' opacity='.7'/><circle cx='214' cy='140' r='20' ${o(0.3)}/>`],
  tour: ['Turizm', '#6A9FB6', '#B7D6DD', `
    <circle cx='490' cy='72' r='34' fill='#F5D58C' opacity='.95'/><path d='M280 200l86-110 56 70 40-40 80 80z' ${o(0.88)}/><path d='M340 200l26-34 24 30z' fill='#9CC1CB' opacity='.7'/>
    <path d='M110 130c60-50 130-50 200-20' stroke='${W}' stroke-width='4' fill='none' stroke-dasharray='2 12' stroke-linecap='round' opacity='.7'/>
    <path d='M318 108l36-18-6 20 18 6-44 8z' fill='${W}'/>`],
  hist: ['Tarix', '#80654C', '#B49474', `
    <path d='M330 80l105-34 105 34z' ${o(0.92)}/><rect x='330' y='88' width='210' height='10' ${o(0.92)}/>
    <g ${o(0.9)}><rect x='346' y='104' width='26' height='72'/><rect x='396' y='104' width='26' height='72'/><rect x='446' y='104' width='26' height='72'/><rect x='496' y='104' width='26' height='72'/></g>
    <rect x='322' y='176' width='226' height='14' rx='3' ${o(0.92)}/>
    <rect x='130' y='80' width='110' height='84' rx='10' fill='#F1E2C4' opacity='.9'/><path d='M146 104h78M146 124h60M146 144h70' stroke='#9C7B58' stroke-width='5' stroke-linecap='round'/>`],
  sci: ['Ilmiy fanlar', '#4B5E90', '#7F94C4', `
    <g fill='none' stroke='${W}' stroke-width='5' opacity='.85'><ellipse cx='430' cy='116' rx='86' ry='30'/><ellipse cx='430' cy='116' rx='86' ry='30' transform='rotate(60 430 116)'/><ellipse cx='430' cy='116' rx='86' ry='30' transform='rotate(-60 430 116)'/></g>
    <circle cx='430' cy='116' r='15' fill='#F2C879'/><circle cx='504' cy='116' r='7' ${o(0.95)}/><circle cx='393' cy='52' r='7' ${o(0.95)}/>
    <path d='M170 70h40v36l30 58a12 12 0 0 1-11 18h-78a12 12 0 0 1-11-18l30-58z' ${o(0.88)}/><path d='M150 140h80l14 26H136z' fill='#7FD1C0' opacity='.85'/>`],
  lang: ['Tillar', '#3F6E8E', '#78A6C0', `
    <circle cx='170' cy='84' r='30' ${o(0.2)}/>
    <rect x='244' y='104' width='96' height='96' rx='12' ${o(0.2)}/>
    <text x='262' y='140' font-family='Arial,sans-serif' font-size='30' font-weight='700' fill='${W}' opacity='.8'>A</text>
    <text x='290' y='164' font-family='Arial,sans-serif' font-size='30' font-weight='700' fill='${W}' opacity='.8'>B</text>
    <text x='308' y='190' font-family='Arial,sans-serif' font-size='30' font-weight='700' fill='${W}' opacity='.8'>C</text>
    <path d='M320 52h150a16 16 0 0 1 16 16v54a16 16 0 0 1-16 16h-84l-34 28v-28h-32a16 16 0 0 1-16-16V68a16 16 0 0 1 16-16z' ${o(0.95)}/>
    <text x='402' y='112' text-anchor='middle' font-family='Arial,Helvetica,sans-serif' font-size='40' font-weight='700' fill='#27406E'>English</text>
    <path d='M470 154h64a14 14 0 0 1 14 14v28l-24-14h-54a14 14 0 0 1-14-14v0a14 14 0 0 1 14-14z' fill='#F2C879' opacity='.95'/>
    <text x='502' y='182' text-anchor='middle' font-family='Arial,sans-serif' font-size='26' font-weight='700' fill='#6B5320'>Ö</text>`],
  math: ['Matematika', '#555B86', '#8A90BC', `
    <g stroke='${W}' stroke-width='2' opacity='.22'><path d='M320 50v140M370 50v140M420 50v140M470 50v140M520 50v140M310 80h230M310 120h230M310 160h230'/></g>
    <path d='M320 180c50-20 70-120 120-120s64 70 100 110' stroke='#F2C879' stroke-width='7' fill='none' stroke-linecap='round'/>
    <text x='120' y='134' font-family='Georgia,serif' font-size='84' fill='${W}' opacity='.9'>π</text><text x='214' y='170' font-family='Georgia,serif' font-size='54' fill='${W}' opacity='.5'>∑</text>`],
  art: ['San’at', '#9B6A78', '#C69AA4', `
    <circle cx='390' cy='104' r='54' ${o(0.9)}/><circle cx='364' cy='84' r='10' fill='#6FA0B8'/><circle cx='398' cy='72' r='10' fill='#F2C879'/><circle cx='424' cy='96' r='10' fill='#7FB89A'/><circle cx='412' cy='132' r='12' fill='#9B6A78'/>
    <path d='M500 196l36-110 14 6-24 112z' ${o(0.9)}/><path d='M538 82l12 6 6-30z' fill='#F2C879'/><path d='M130 150c40-60 90 20 130-30' stroke='${W}' stroke-width='8' fill='none' stroke-linecap='round' opacity='.55'/>`],
  health: ['Salomatlik', '#437F7C', '#7DB4AE', `
    <rect x='350' y='56' width='120' height='120' rx='28' ${o(0.92)}/><path d='M398 78h24v34h34v24h-34v34h-24v-34h-34v-24h34z' fill='#437F7C'/>
    <path d='M120 150h60l16-34 28 66 22-46h40' stroke='${W}' stroke-width='6' fill='none' stroke-linecap='round' stroke-linejoin='round' opacity='.85'/><circle cx='520' cy='80' r='10' ${o(0.4)}/>`],
  book: ['Kitob va bilim', '#5D6B7C', '#93A3B6', `
    <rect x='330' y='150' width='190' height='34' rx='6' fill='#F2C879'/><rect x='344' y='112' width='168' height='34' rx='6' ${o(0.92)}/><rect x='322' y='74' width='180' height='34' rx='6' fill='#7FB5A8'/>
    <path d='M360 74v34M470 74v34' stroke='#fff' stroke-width='3' opacity='.5'/><path d='M150 100l80-34 80 34-80 34z' ${o(0.9)}/><path d='M184 118v34c14 12 62 12 92 0v-34' ${o(0.7)}/><path d='M308 100v52' stroke='${W}' stroke-width='4' opacity='.8'/>`],
  mix1: ['Aralash 1', '#5D7C70', '#9DBBA9', `
    <circle cx='400' cy='110' r='64' ${o(0.2)}/><rect x='430' y='60' width='96' height='96' rx='24' ${o(0.35)} transform='rotate(14 478 108)'/><circle cx='340' cy='160' r='26' fill='#F2C879' opacity='.9'/>
    <path d='M120 170c30-60 80-60 110 0' stroke='${W}' stroke-width='8' fill='none' stroke-linecap='round' opacity='.45'/><rect x='500' y='150' width='60' height='16' rx='8' ${o(0.5)}/>`],
  mix2: ['Aralash 2', '#6F6A8E', '#A9A5C6', `
    <path d='M330 180l60-120 60 120z' ${o(0.4)}/><circle cx='500' cy='96' r='44' ${o(0.3)}/><rect x='430' y='130' width='110' height='54' rx='14' ${o(0.85)}/><circle cx='360' cy='84' r='14' fill='#F2C879'/>
    <path d='M110 70h110M110 100h70' stroke='${W}' stroke-width='8' stroke-linecap='round' opacity='.45'/>`],
  mix3: ['Aralash 3', '#4F7388', '#86AABD', `
    <rect x='340' y='56' width='80' height='130' rx='40' ${o(0.88)}/><rect x='436' y='86' width='80' height='100' rx='40' fill='#F2C879' opacity='.9'/><circle cx='400' cy='120' r='12' fill='#4F7388'/>
    <circle cx='160' cy='96' r='34' ${o(0.2)}/><circle cx='224' cy='150' r='20' ${o(0.3)}/>`],
};

/* Bannerlar faqat kerak bo‘lganda yasaladi (sahifa ochilishida 2×N ta katta SVG qurilmaydi) va bitta Blob URL
   sifatida keshlanadi: kartalarning style'ida uzun data: satr emas, qisqa havola bo‘ladi, rasm esa bir marta dekod qilinadi. */
const bannerUrlCache = new Map();
const cachedBannerUrl = (id, make) => {
  if (bannerUrlCache.has(id)) return bannerUrlCache.get(id);
  let url = make();
  try {
    if (typeof Blob !== 'undefined' && typeof URL !== 'undefined' && URL.createObjectURL) {
      const svg = decodeURIComponent(url.slice(url.indexOf(',') + 1));
      url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    }
  } catch { /* Blob ishlamasa data: havola qoladi */ }
  bannerUrlCache.set(id, url);
  return url;
};
export const BANNERS = Object.entries(SCENES).map(([key, [label, c1, c2, body]]) => ({
  key,
  label,
  get src() { return cachedBannerUrl(`${key}:s`, () => wrap(c1, c2, body)); },
  get wide() { return cachedBannerUrl(`${key}:w`, () => wrap(c1, c2, body, true)); },
}));
const BY_KEY = Object.fromEntries(BANNERS.map((b) => [b.key, b]));

const GUESS = [
  [/\bit\b|dastur|kompyut|web|kod|informat|python|sayt/i, 'it'],
  [/texnolog|sun.iy|robot|\bai\b|elektron/i, 'tech'],
  [/psixolog|ruhiy|xulq/i, 'psy'],
  [/pedagog|metodik|ta.lim|o.qituvchi|dars/i, 'ped'],
  [/iqtisod|biznes|moliya|marketing|savdo|statistik|buxgalter/i, 'eco'],
  [/turizm|sayoh|mehmon|geograf/i, 'tour'],
  [/tarix|huquq|davlat|siyos|arxeolog/i, 'hist'],
  [/fizik|kimyo|biolog|ilmiy|astronom|ekolog/i, 'sci'],
  [/ingliz|turk|rus|nemis|fransuz|koreys|arab|\btil|grammat|lingv/i, 'lang'],
  [/matem|algebr|geometr|hisob/i, 'math'],
  [/san.at|rasm|dizayn|musiq|adabiyot/i, 'art'],
  [/tibbiyot|salomat|sog.liq|sport/i, 'health'],
];
const MIX = ['mix1', 'mix2', 'mix3', 'book'];

export function guessBannerKey(name = '', seed = 0) {
  const hit = GUESS.find(([re]) => re.test(name));
  return hit ? hit[1] : MIX[Math.abs(seed) % MIX.length];
}

/* accent: `img:<kalit>` yoki eski rang nomi. Nom bo‘yicha o‘zi mos banner tanlaydi. */
export function bannerFor(accent, name = '', seed = 0) {
  const key = typeof accent === 'string' && accent.startsWith('img:') ? accent.slice(4) : '';
  return (BY_KEY[key] || BY_KEY[guessBannerKey(name, seed)]).src;
}
/* Sahifa tepasidagi keng banner: rasm o‘ng tomonda, chap tomoni sarlavha uchun bo‘sh */
export function bannerWideFor(accent, name = '', seed = 0) {
  const key = typeof accent === 'string' && accent.startsWith('img:') ? accent.slice(4) : '';
  return (BY_KEY[key] || BY_KEY[guessBannerKey(name, seed)]).wide;
}
export const bannerKeyOf = (accent) => (typeof accent === 'string' && accent.startsWith('img:') && BY_KEY[accent.slice(4)] ? accent.slice(4) : '');
