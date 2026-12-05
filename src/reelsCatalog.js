// Reels rejimidagi musiqa ro'yxati (sozlamalar oynasi va audio dvigatel shu yerdan o'qiydi).
//
// 1) SYNTH_MOODS — brauzerning o'zida sintez qilinadigan ORIGINAL loop'lar.
//    Reels/shorts'larda eng ko'p ishlatiladigan janrlar uslubida (phonk, hype/dance, trap, afro, lo-fi).
//    Hech bir mavjud qo'shiqning kuyi ishlatilmagan — mualliflik huquqi muammosi yo'q.
//
// 2) REELS_TRACKS — haqiqiy mp3 treklar. Bo'sh turibdi. Qo'shish uchun:
//      a) mp3 faylni  public/music/  papkasiga qo'ying (masalan public/music/trek1.mp3)
//      b) quyidagi ro'yxatga bitta qator yozing:
//         { id: 'trek1', label: 'Trek 1', src: '/music/trek1.mp3' },
//    Faqat o'zingizda litsenziyasi bor (sotib olingan, muallif ruxsat bergan yoki tijoriy
//    foydalanishga ruxsat etilgan "royalty-free") treklarni qo'ying. Instagram/TikTok'dagi
//    mashhur qo'shiqlarni shunchaki yuklab qo'yish mualliflik huquqini buzadi.
export const SYNTH_MOODS = [
  { id: 'hype', label: 'Hype' },
  { id: 'lofi', label: 'Lo-fi' },
  { id: 'phonk', label: 'Phonk' },
  { id: 'dembow', label: 'Dembow' },
  { id: 'wave', label: 'Synthwave' },
  { id: 'trap', label: 'Trap' },
  { id: 'afro', label: 'Afro' },
  { id: 'game', label: '8-bit' },
  { id: 'sharq', label: 'Sharq' },
  { id: 'jersey', label: 'Jersey' },
  { id: 'funk', label: 'Funk' },
];

export const REELS_TRACKS = [
  // { id: 'trek1', label: 'Trek 1', src: '/music/trek1.mp3' },
];

export const MUSIC_OPTIONS = [...SYNTH_MOODS, ...REELS_TRACKS.map(({ id, label }) => ({ id, label }))];
export const DEFAULT_TRACK = 'hype';

// Haqiqiy VIDEO fonlar (Reels rejimi). Fayllarni public/videos/ papkasiga qo'ying.
// Savol raqamiga qarab navbat bilan almashadi. Fayl yo'q bo'lsa, o'sha o'rinda chizilgan sahna ko'rsatiladi.
// Tavsiya: vertikal (9:16), 720x1280, 5-10 soniya (aylanuvchi loop), ovozsiz, H.264 .mp4, 2-5 MB.
export const REELS_VIDEOS = [
  '/videos/ocean.mp4',    // dengiz tubi
  '/videos/space.mp4',    // koinot, galaktika
  '/videos/animals.mp4',  // hayvonlar olami
  '/videos/city.mp4',     // tungi shahar
  '/videos/f1.mp4',       // Formula 1
  '/videos/skydive.mp4',  // parashyut
  '/videos/balloons.mp4', // havo sharlari / tog'lar
  '/videos/aurora.mp4',   // shimol nuri
];
