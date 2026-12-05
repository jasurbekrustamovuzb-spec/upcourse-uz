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

// Haqiqiy VIDEO fonlar (Reels rejimi). Ikki yo'li bor, ikkalasini aralashtirsa ham bo'ladi:
//   1) HAVOLA orqali (yuklash shart emas): to'g'ridan-to'g'ri video fayl manzili, oxiri .mp4 yoki .webm
//        'https://sayt.com/papka/dengiz.mp4'
//   2) O'z faylingiz: public/videos/ papkaga qo'ying va  '/videos/dengiz.mp4'  deb yozing.
// Savol raqamiga qarab navbat bilan almashadi. Havola ishlamasa yoki ro'yxat bo'sh bo'lsa,
// o'sha o'rinda chizilgan sahna ko'rsatiladi (sayt buzilmaydi).
//
// ESLATMA: YouTube / Instagram / TikTok SAHIFA havolalari ishlamaydi (ular video fayl emas).
// Faqat tijoriy foydalanishga ruxsat berilgan videolarni oling (masalan Pexels, Pixabay, Mixkit).
// Boshqa birovning serveridagi havola o'chib ketishi mumkin. Tavsiya: 5-15 soniya, 720p, 3 MB dan kam.
export const REELS_VIDEOS = [
  'https://assets.mixkit.co/videos/44868/44868-360.mp4', // Marjon rifi va baliqlar
  'https://assets.mixkit.co/videos/1610/1610-360.mp4', // Kosmosdagi yulduzlar
  'https://assets.mixkit.co/videos/11054/11054-360.mp4', // Sherlar
  'https://assets.mixkit.co/videos/40640/40640-360.mp4', // Katta shaharda tungi sayr
  'https://assets.mixkit.co/videos/4647/4647-360.mp4', // Tog'lar ustida parashyutchi
  'https://assets.mixkit.co/videos/4291/4291-360.mp4', // Baliqlar to'dasi
  'https://assets.mixkit.co/videos/29351/29351-360.mp4', // Yer sayyorasi aylanishi
  'https://assets.mixkit.co/videos/3668/3668-360.mp4', // Fillar
  'https://assets.mixkit.co/videos/41375/41375-360.mp4', // Shahar ustidan, kech tushganda
  'https://assets.mixkit.co/videos/6813/6813-360.mp4', // Samolyotdan sakrayotgan parashyutlar
  'https://assets.mixkit.co/videos/12816/12816-360.mp4', // Rif ichida suzish
  'https://assets.mixkit.co/videos/14185/14185-360.mp4', // Nebula
  'https://assets.mixkit.co/videos/4071/4071-360.mp4', // Jigarrang ayiqlar
  'https://assets.mixkit.co/videos/42048/42048-360.mp4', // Tungi transport, havodan
  'https://assets.mixkit.co/videos/3478/3478-360.mp4', // Ekstremal skydiving
  'https://assets.mixkit.co/videos/4465/4465-360.mp4', // Dengiz toshbaqasi
  'https://assets.mixkit.co/videos/19636/19636-360.mp4', // Somon yo'li
  'https://assets.mixkit.co/videos/4177/4177-360.mp4', // Gorillalar
  'https://assets.mixkit.co/videos/42343/42343-360.mp4', // Tungi shahar harakati
  'https://assets.mixkit.co/videos/13934/13934-360.mp4', // Parashyut mashqi
  'https://assets.mixkit.co/videos/7255/7255-360.mp4', // Klounfish va anemon
  'https://assets.mixkit.co/videos/14151/14151-360.mp4', // Yulduzlar va nebulalar orasida
  'https://assets.mixkit.co/videos/4649/4649-360.mp4', // To'tiqushlar
  'https://assets.mixkit.co/videos/41161/41161-360.mp4', // Tungi asosiy ko'cha
  'https://assets.mixkit.co/videos/13933/13933-360.mp4', // Bulutli kunda parashyutchilar
  'https://assets.mixkit.co/videos/35659/35659-360.mp4', // Suv ostida yorug'lik nurlari
  'https://assets.mixkit.co/videos/32910/32910-360.mp4', // Koinotni kashf etish
  'https://assets.mixkit.co/videos/4285/4285-360.mp4', // Tuyalar
  'https://assets.mixkit.co/videos/4451/4451-360.mp4', // Tokio, sokin tungi ko'cha
  'https://assets.mixkit.co/videos/11893/11893-360.mp4', // Parashyutchi qo'nishi
  'https://assets.mixkit.co/videos/4133/4133-360.mp4', // Delfinlar
  'https://assets.mixkit.co/videos/30889/30889-360.mp4', // Nebulalar ichidan o'tish
  'https://assets.mixkit.co/videos/1706/1706-360.mp4', // Burgut
  'https://assets.mixkit.co/videos/40746/40746-360.mp4', // Tungi shahar ko'chalari
  'https://assets.mixkit.co/videos/45292/45292-360.mp4', // Paraplan tog' ustida
  'https://assets.mixkit.co/videos/17950/17950-360.mp4', // Lionfish
  'https://assets.mixkit.co/videos/45020/45020-360.mp4', // Qora tuynuk
];
