/* Reels rejimi uchun harakatlanuvchi sahnalar: SVG + CSS animatsiya.
   Hech qanday rasm yuklanmaydi va unicode/emoji ishlatilmaydi — hammasi kod bilan chizilgan.
   Faqat transform/opacity animatsiya qilinadi (telefonda yengil). Faol bo'lmagan slaydlarda
   animatsiya to'xtab turadi (--run: paused). */
import { useId } from 'react';

export const SCENE_COUNT = 8;
export const SCENE_NAMES = ['Dengiz tubi', 'Koinot', 'Hayvonlar olami', 'Tungi shahar', 'Formula 1', 'Parashyut', 'Shar va tog‘lar', 'Shimol nuri'];

export const SCENE_CSS = `
.rs-svg{position:absolute;inset:0;width:100%;height:100%;display:block}
.rs-a{animation-duration:var(--d,10s);animation-delay:var(--l,0s);animation-iteration-count:infinite;animation-timing-function:linear;animation-play-state:var(--run,running);transform-box:fill-box;transform-origin:50% 50%;will-change:transform}
.rs-alt{animation-direction:alternate;animation-timing-function:ease-in-out}
@keyframes rs-swimR{from{transform:translateX(-140px)}to{transform:translateX(500px)}}
@keyframes rs-swimL{from{transform:translateX(500px)}to{transform:translateX(-140px)}}
@keyframes rs-pass{from{transform:translateX(-260px)}to{transform:translateX(620px)}}
@keyframes rs-passL{from{transform:translateX(620px)}to{transform:translateX(-260px)}}
@keyframes rs-bob{from{transform:translateY(-6px)}to{transform:translateY(6px)}}
@keyframes rs-shake{from{transform:translateY(-1.4px)}to{transform:translateY(1.4px)}}
@keyframes rs-float{from{transform:translate(-5px,-8px) rotate(-2deg)}to{transform:translate(5px,8px) rotate(2deg)}}
@keyframes rs-rise{0%{transform:translateY(0);opacity:0}10%{opacity:.85}90%{opacity:.4}100%{transform:translateY(-720px);opacity:0}}
@keyframes rs-up{from{transform:translateY(0)}to{transform:translateY(-860px)}}
@keyframes rs-fall{from{transform:translate(0,0)}to{transform:translate(34px,720px)}}
@keyframes rs-sway{from{transform:rotate(-6deg)}to{transform:rotate(6deg)}}
@keyframes rs-swing{from{transform:rotate(-6deg)}to{transform:rotate(6deg)}}
@keyframes rs-leg{from{transform:rotate(18deg)}to{transform:rotate(-18deg)}}
@keyframes rs-spin{to{transform:rotate(360deg)}}
@keyframes rs-spinr{to{transform:rotate(-360deg)}}
@keyframes rs-twinkle{from{opacity:.15}to{opacity:1}}
@keyframes rs-breathe{from{transform:scale(1)}to{transform:scale(1.1)}}
@keyframes rs-zoom{from{transform:scale(1)}to{transform:scale(1.14)}}
@keyframes rs-flick{from{transform:scaleY(.7)}to{transform:scaleY(1.35)}}
@keyframes rs-flap{from{transform:scaleY(1)}to{transform:scaleY(.2)}}
@keyframes rs-blink{0%,49%{opacity:1}50%,100%{opacity:.08}}
@keyframes rs-shoot{0%{opacity:0;transform:translate(0,0)}3%{opacity:1}13%,100%{opacity:0;transform:translate(-260px,170px)}}
@keyframes rs-fly{from{transform:translate(0,0)}to{transform:translate(340px,-780px)}}
@keyframes rs-scroll28{to{transform:translateX(-28px)}}
@keyframes rs-scroll60{to{transform:translateX(-60px)}}
@keyframes rs-scroll360{to{transform:translateX(-360px)}}
@keyframes rs-speed{from{transform:translateX(440px)}to{transform:translateX(-200px)}}
@keyframes rs-lamp{0%,6%{opacity:.12}10%,84%{opacity:1}92%,100%{opacity:.12}}
@keyframes rs-sun{from{transform:translateY(26px)}to{transform:translateY(-14px)}}
@keyframes rs-aur{from{transform:scaleY(.8) translateX(-14px);opacity:.4}to{transform:scaleY(1.15) translateX(14px);opacity:.85}}
@keyframes rs-drift{from{transform:translateX(-34px)}to{transform:translateX(34px)}}
.rs-swim-R{animation-name:rs-swimR}.rs-swim-L{animation-name:rs-swimL}.rs-pass{animation-name:rs-pass}.rs-passL{animation-name:rs-passL}
.rs-bob{animation-name:rs-bob}.rs-shake{animation-name:rs-shake}.rs-float{animation-name:rs-float}.rs-rise{animation-name:rs-rise}.rs-up{animation-name:rs-up}.rs-fall{animation-name:rs-fall}
.rs-sway{animation-name:rs-sway;transform-origin:50% 100%}.rs-swayT{animation-name:rs-sway;transform-origin:50% 0}
.rs-swing{animation-name:rs-swing;transform-origin:50% 0}.rs-leg{animation-name:rs-leg;transform-origin:50% 0}
.rs-spin{animation-name:rs-spin}.rs-spinr{animation-name:rs-spinr}.rs-twinkle{animation-name:rs-twinkle}
.rs-breathe{animation-name:rs-breathe}.rs-zoom{animation-name:rs-zoom;transform-origin:50% 100%}
.rs-flick{animation-name:rs-flick;transform-origin:50% 0}.rs-flap{animation-name:rs-flap}
.rs-blink{animation-name:rs-blink;animation-timing-function:steps(1,end)}.rs-shoot{animation-name:rs-shoot}
.rs-fly{animation-name:rs-fly}.rs-scroll28{animation-name:rs-scroll28}.rs-scroll60{animation-name:rs-scroll60}.rs-scroll360{animation-name:rs-scroll360}
.rs-speed{animation-name:rs-speed}.rs-lamp{animation-name:rs-lamp;animation-timing-function:steps(1,end)}
.rs-sun{animation-name:rs-sun}.rs-aur{animation-name:rs-aur}.rs-drift{animation-name:rs-drift}
@media(prefers-reduced-motion:reduce){.rs-a{animation:none!important}}
`;

const ALT = new Set(['bob', 'shake', 'float', 'sway', 'swayT', 'swing', 'leg', 'twinkle', 'breathe', 'zoom', 'flick', 'flap', 'sun', 'aur', 'drift']);
const r = (k) => { const x = Math.sin(k * 12.9898) * 43758.5453; return x - Math.floor(x); };

// Animatsiyali guruh. t — statik joylashuv (transform), c — animatsiya turi, d — davomiylik (s), l — kechikish (s).
function A({ c, d = 10, l = 0, t, children }) {
  const cls = `rs-a rs-${c}${ALT.has(c) ? ' rs-alt' : ''}`;
  const g = <g className={cls} style={{ '--d': `${d}s`, '--l': `${l}s` }}>{children}</g>;
  return t ? <g transform={t}>{g}</g> : g;
}

function Stars({ n = 18, seed = 1, w = 360, h = 400, rMax = 1.5 }) {
  return Array.from({ length: n }, (_, k) => <circle key={k} cx={Math.round(r(seed + k * 3) * w)} cy={Math.round(r(seed + k * 7 + 1) * h)} r={(0.5 + r(seed + k * 5) * rMax).toFixed(1)} fill="#fff" />);
}

/* ---------- 1. Dengiz tubi ---------- */
function Fish({ y, s = 1, flip, d, l, c1, c2 }) {
  return (
    <g transform={`translate(0 ${y})`}>
      <A c={flip ? 'swim-L' : 'swim-R'} d={d} l={l}>
        <A c="bob" d={1.2 + r(y) * 1.2} l={-r(y * 3)}>
          <g transform={`scale(${flip ? -s : s} ${s})`}>
            <path d="M2 0 L-13 -10 Q-8 0 -13 10Z" fill={c2} />
            <path d="M0 0 C8 -11 26 -11 36 0 C26 11 8 11 0 0Z" fill={c1} />
            <path d="M13 -9 L19 -17 L25 -9.5Z" fill={c2} />
            <path d="M15 -8 Q20 0 15 8" stroke={c2} strokeWidth="2.4" fill="none" opacity=".8" />
            <circle cx="29" cy="-2" r="2.5" fill="#fff" /><circle cx="29.7" cy="-2" r="1.2" fill="#111" />
          </g>
        </A>
      </A>
    </g>
  );
}
function Ocean({ u }) {
  const fish = [
    { y: 160, s: 1.3, d: 24, l: -4, c1: '#ffb703', c2: '#fb8500' }, { y: 236, s: 0.9, flip: 1, d: 18, l: -9, c1: '#4cc9f0', c2: '#4361ee' },
    { y: 318, s: 1.7, d: 32, l: -15, c1: '#f72585', c2: '#7209b7' }, { y: 400, s: 0.8, flip: 1, d: 15, l: -2, c1: '#90e0ef', c2: '#0077b6' },
    { y: 470, s: 1.1, d: 21, l: -11, c1: '#80ed99', c2: '#38a3a5' }, { y: 540, s: 1.4, flip: 1, d: 27, l: -20, c1: '#ff9e00', c2: '#d00000' },
  ];
  return (
    <>
      <defs><linearGradient id={`${u}o`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1384c4" /><stop offset=".5" stopColor="#06476f" /><stop offset="1" stopColor="#021428" /></linearGradient></defs>
      <rect width="360" height="640" fill={`url(#${u}o)`} />
      {[[40, 90], [150, 60], [250, 110]].map(([x, w], k) => <A key={k} c="swayT" d={9 + k * 3} l={-k * 2} t={`translate(${x} -10)`}><path d={`M0 0 L${w} 0 L${w + 90} 660 L${w - 60} 660Z`} fill="#fff" opacity=".07" /></A>)}
      <A c="swim-R" d={70} l={-30} t="translate(0 105)"><path d="M0 20 C30 -10 110 -12 150 14 C170 24 190 10 212 -8 C206 14 214 30 236 36 C210 34 196 30 176 42 C120 62 40 62 0 20Z" fill="#0a4a78" opacity=".5" /></A>
      {fish.map((f, k) => <Fish key={k} {...f} />)}
      {Array.from({ length: 6 }, (_, k) => <Fish key={`m${k}`} y={190 + k * 9 + (k % 2) * 12} s={0.4} d={13} l={-2 - k * 0.35} c1="#ffd166" c2="#ef8354" />)}
      <A c="float" d={7} t="translate(285 380)"><g><path d="M-18 0 A18 15 0 0 1 18 0 Q9 4 0 0 Q-9 4 -18 0Z" fill="#ff9ecb" opacity=".85" /><circle cx="-5" cy="-6" r="3" fill="#fff" opacity=".5" />{[-12, -4, 4, 12].map((x, k) => <A key={k} c="swayT" d={2 + k * 0.4} l={-k * 0.5} t={`translate(${x} 2)`}><path d="M0 0 Q-3 14 0 26" stroke="#ffb3d9" strokeWidth="2" fill="none" strokeLinecap="round" /></A>)}</g></A>
      {Array.from({ length: 16 }, (_, k) => <A key={k} c="rise" d={8 + r(k) * 9} l={-r(k + 9) * 14} t={`translate(${14 + Math.round(r(k * 2 + 1) * 330)} 660)`}><circle r={2 + r(k + 4) * 4} fill="none" stroke="#bdeaff" strokeWidth="1.2" /></A>)}
      <path d="M0 612 Q90 584 180 606 T360 596 V640 H0Z" fill="#c9a86a" opacity=".9" />
      <path d="M40 620 Q60 600 90 620Z" fill="#8d6e3f" /><path d="M250 626 Q275 598 310 626Z" fill="#8d6e3f" />
      {[18, 56, 96, 150, 205, 258, 310, 346].map((x, k) => <A key={k} c="sway" d={3 + (k % 3)} l={-k * 0.7} t={`translate(${x} 626)`}><path d={`M0 0 Q-10 ${-30 - k * 3} 0 ${-62 - k * 4} Q10 ${-92 - k * 4} 0 ${-120 - (k % 3) * 18}`} stroke={['#2dd36f', '#1faa59', '#7ae582'][k % 3]} strokeWidth={6 - (k % 2)} fill="none" strokeLinecap="round" /></A>)}
      <g transform="translate(120 618)"><circle r="12" fill="#ff5d8f" /><circle cx="14" cy="-4" r="9" fill="#ff8fab" /><circle cx="-12" cy="-6" r="8" fill="#f72585" /></g>
    </>
  );
}

/* ---------- 2. Koinot ---------- */
function Space({ u }) {
  return (
    <>
      <defs>
        <linearGradient id={`${u}s`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#090424" /><stop offset=".55" stopColor="#1a0c4a" /><stop offset="1" stopColor="#050212" /></linearGradient>
        <radialGradient id={`${u}g`}><stop offset="0" stopColor="#ffe6ff" stopOpacity=".95" /><stop offset=".35" stopColor="#b57bff" stopOpacity=".6" /><stop offset="1" stopColor="#6d3bff" stopOpacity="0" /></radialGradient>
        <radialGradient id={`${u}n`}><stop offset="0" stopColor="#ff4fa3" stopOpacity=".55" /><stop offset="1" stopColor="#ff4fa3" stopOpacity="0" /></radialGradient>
        <radialGradient id={`${u}p`} cx=".35" cy=".3"><stop offset="0" stopColor="#ffd6a5" /><stop offset="1" stopColor="#e76f51" /></radialGradient>
        <radialGradient id={`${u}m`} cx=".35" cy=".3"><stop offset="0" stopColor="#ff8a65" /><stop offset="1" stopColor="#a4161a" /></radialGradient>
        <radialGradient id={`${u}b`} cx=".35" cy=".3"><stop offset="0" stopColor="#9be7ff" /><stop offset="1" stopColor="#1d4ed8" /></radialGradient>
      </defs>
      <rect width="360" height="640" fill={`url(#${u}s)`} />
      <A c="breathe" d={9} t="translate(60 440)"><circle r="160" fill={`url(#${u}n)`} /></A>
      <A c="twinkle" d={3} l={-1}><Stars n={22} seed={3} h={640} /></A>
      <A c="twinkle" d={4.6} l={-3}><Stars n={22} seed={40} h={640} rMax={1.1} /></A>
      <A c="twinkle" d={6.2} l={-2}><Stars n={16} seed={90} h={640} rMax={2} /></A>
      <g transform="translate(262 170) scale(1 .62)"><A c="spin" d={110}><ellipse rx="98" ry="28" fill={`url(#${u}g)`} transform="rotate(32)" /><ellipse rx="98" ry="28" fill={`url(#${u}g)`} transform="rotate(-32)" /><ellipse rx="70" ry="18" fill={`url(#${u}g)`} transform="rotate(90)" /><circle r="13" fill="#fff" opacity=".9" /></A></g>
      <A c="float" d={8} t="translate(78 520)"><g><ellipse rx="56" ry="12" fill="none" stroke="#ffe8b0" strokeWidth="5" opacity=".7" transform="rotate(-18)" /><circle r="31" fill={`url(#${u}p)`} /><path d="M-30 -6 Q0 4 30 -8" stroke="#c75d3f" strokeWidth="4" fill="none" opacity=".6" /><path d="M-52 10 A56 12 0 0 0 40 21" stroke="#ffe8b0" strokeWidth="5" fill="none" opacity=".75" transform="rotate(-18)" /></g></A>
      <g transform="translate(298 440)"><A c="float" d={9} l={-3}><circle r="21" fill={`url(#${u}m)`} /><circle cx="-6" cy="-5" r="4" fill="#7a0f16" opacity=".6" /><circle cx="7" cy="7" r="3" fill="#7a0f16" opacity=".6" /></A><A c="spin" d={13}><circle r="38" fill="none" /><circle cx="38" cy="0" r="5" fill="#d9d9e3" /></A></g>
      <A c="bob" d={6} l={-2} t="translate(190 118)"><circle r="12" fill={`url(#${u}b)`} /></A>
      <A c="float" d={11} l={-5} t="translate(40 240)"><circle r="8" fill="#9bf6ff" opacity=".9" /></A>
      <A c="fly" d={15} l={-2} t="translate(20 690)"><g transform="rotate(23)"><A c="flick" d={0.18} t="translate(0 18)"><path d="M-6 0 Q0 30 6 0Z" fill="#ffb703" /><path d="M-3 0 Q0 16 3 0Z" fill="#fff3b0" /></A><path d="M-9 4 L-20 22 L-9 18Z" fill="#ef476f" /><path d="M9 4 L20 22 L9 18Z" fill="#ef476f" /><path d="M0 -32 C11 -20 11 8 9 18 L-9 18 C-11 8 -11 -20 0 -32Z" fill="#f1f5f9" /><path d="M0 -32 C6 -26 8 -20 9 -14 L-9 -14 C-8 -20 -6 -26 0 -32Z" fill="#ef476f" /><circle cy="-4" r="5" fill="#38bdf8" stroke="#94a3b8" strokeWidth="1.5" /></g></A>
      {[[340, 60, 7, -1], [300, 230, 9, -4], [250, 20, 11, -7]].map(([x, y, d, l], k) => <A key={k} c="shoot" d={d} l={l} t={`translate(${x} ${y})`}><line x1="0" y1="0" x2="50" y2="-32" stroke="#fff" strokeWidth="2" strokeLinecap="round" /></A>)}
    </>
  );
}

/* ---------- 3. Hayvonlar olami (savanna) ---------- */
const DARK = '#1d0f2a';
function Elephant() {
  return (
    <g>
      <path d="M-36 -6 Q-45 4 -41 20" stroke={DARK} strokeWidth="3" fill="none" strokeLinecap="round" />
      {[[-24, 0], [-10, 1], [12, 0], [26, 1]].map(([x, p], k) => <A key={k} c="leg" d={0.9} l={p ? -0.9 : 0} t={`translate(${x} 14)`}><rect x="-5.5" y="0" width="11" height="23" rx="4" fill={DARK} /></A>)}
      <ellipse rx="37" ry="23" fill={DARK} />
      <circle cx="37" cy="-5" r="15" fill={DARK} />
      <ellipse cx="29" cy="1" rx="10" ry="16" fill="#2c1740" />
      <path d="M47 3 Q62 10 57 32" stroke={DARK} strokeWidth="8" fill="none" strokeLinecap="round" />
      <path d="M45 10 Q56 15 58 8" stroke="#f3e9d2" strokeWidth="3" fill="none" strokeLinecap="round" />
      <circle cx="42" cy="-8" r="1.8" fill="#f3e9d2" />
    </g>
  );
}
function Giraffe() {
  return (
    <g>
      <path d="M-25 -4 Q-32 6 -30 22" stroke={DARK} strokeWidth="2.5" fill="none" strokeLinecap="round" />
      {[[-17, 0], [-8, 1], [10, 0], [19, 1]].map(([x, p], k) => <A key={k} c="leg" d={1.1} l={p ? -1.1 : 0} t={`translate(${x} 8)`}><path d="M0 0 L0 50" stroke={DARK} strokeWidth="4.5" strokeLinecap="round" /></A>)}
      <ellipse rx="27" ry="13" fill={DARK} />
      <path d="M15 -6 L35 -74" stroke={DARK} strokeWidth="10" strokeLinecap="round" />
      <ellipse cx="42" cy="-78" rx="12" ry="6.5" fill={DARK} transform="rotate(-18 42 -78)" />
      <path d="M36 -84 L35 -92 M42 -85 L43 -93" stroke={DARK} strokeWidth="2" strokeLinecap="round" />
      {[[-12, -2], [4, 3], [14, -4], [20, -22], [26, -44]].map(([x, y], k) => <circle key={k} cx={x} cy={y} r="3.2" fill="#3a1f4d" />)}
    </g>
  );
}
function Savanna({ u }) {
  return (
    <>
      <defs>
        <linearGradient id={`${u}v`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2b1055" /><stop offset=".4" stopColor="#c23b6b" /><stop offset=".72" stopColor="#ff8a3d" /><stop offset="1" stopColor="#ffd166" /></linearGradient>
        <radialGradient id={`${u}h`}><stop offset="0" stopColor="#fff3c4" stopOpacity=".75" /><stop offset="1" stopColor="#fff3c4" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="360" height="640" fill={`url(#${u}v)`} />
      <A c="twinkle" d={4}><Stars n={12} seed={7} h={170} /></A>
      <A c="breathe" d={7} t="translate(180 392)"><circle r="120" fill={`url(#${u}h)`} /><circle r="56" fill="#fff6d6" /></A>
      <path d="M0 440 Q90 392 180 430 T360 410 V640 H0Z" fill="#7a2f58" opacity=".85" />
      <path d="M0 490 Q110 450 220 486 T360 470 V640 H0Z" fill="#4a1d49" />
      {[[62, 520, 1], [304, 528, 0.85]].map(([x, y, s], k) => <g key={k} transform={`translate(${x} ${y}) scale(${s})`}><path d="M-2 0 L-2 -42 Q-8 -52 -14 -58 M-2 -40 Q6 -50 14 -60" stroke={DARK} strokeWidth="4" fill="none" strokeLinecap="round" /><ellipse cy="-62" rx="44" ry="9" fill={DARK} /><ellipse cx="-18" cy="-70" rx="26" ry="7" fill={DARK} /></g>)}
      <rect y="560" width="360" height="80" fill={DARK} />
      <A c="pass" d={44} l={-12} t="translate(0 540)"><A c="bob" d={0.9}><g transform="scale(1.15)"><Elephant /></g></A></A>
      <A c="passL" d={56} l={-34} t="translate(0 528)"><A c="bob" d={1.1}><g transform="scale(-1 1)"><Giraffe /></g></A></A>
      {[[110, 70, 20, -3], [190, 110, 28, -11], [250, 150, 24, -17], [40, 205, 34, -25], [300, 90, 31, -8]].map(([x, y, d, l], k) => <A key={k} c={k % 2 ? 'passL' : 'pass'} d={d} l={l} t={`translate(${x - 180} ${y})`}><A c="flap" d={0.45 + (k % 3) * 0.1}><path d="M-11 0 Q-5 -8 0 0 Q5 -8 11 0" stroke="#2a0f2f" strokeWidth="2.4" fill="none" strokeLinecap="round" /></A></A>)}
      {Array.from({ length: 16 }, (_, k) => <A key={k} c="sway" d={2.4 + r(k) * 2} l={-r(k + 5) * 3} t={`translate(${k * 24 + 6} 642)`}><path d={`M0 0 Q-3 ${-16 - r(k + 2) * 12} ${(r(k + 7) - 0.5) * 8} ${-30 - r(k + 3) * 16}`} stroke="#0f0618" strokeWidth="4" fill="none" strokeLinecap="round" /></A>)}
    </>
  );
}

/* ---------- 4. Tungi shahar ---------- */
function City({ u }) {
  const far = [[0, 52, 150], [44, 42, 215], [80, 62, 170], [136, 46, 255], [176, 56, 195], [226, 42, 235], [260, 62, 160], [316, 52, 205]];
  const near = [[-10, 70, 190], [56, 52, 270], [102, 66, 215], [162, 50, 320], [208, 72, 185], [274, 56, 255], [326, 44, 205]];
  return (
    <>
      <defs>
        <linearGradient id={`${u}c`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#040a20" /><stop offset=".55" stopColor="#15245c" /><stop offset="1" stopColor="#4a2f78" /></linearGradient>
        <radialGradient id={`${u}mn`}><stop offset="0" stopColor="#fff8dc" stopOpacity=".6" /><stop offset="1" stopColor="#fff8dc" stopOpacity="0" /></radialGradient>
        <pattern id={`${u}w1`} width="12" height="15" patternUnits="userSpaceOnUse"><rect x="3" y="4" width="5" height="7" fill="#ffd166" /></pattern>
        <pattern id={`${u}w2`} width="16" height="19" patternUnits="userSpaceOnUse"><rect x="5" y="5" width="6" height="8" fill="#8ecae6" /></pattern>
      </defs>
      <rect width="360" height="640" fill={`url(#${u}c)`} />
      <A c="twinkle" d={3.4}><Stars n={26} seed={11} h={330} /></A>
      <circle cx="282" cy="128" r="70" fill={`url(#${u}mn)`} /><circle cx="282" cy="128" r="27" fill="#fff8dc" /><circle cx="274" cy="121" r="5" fill="#e6dcb8" opacity=".6" /><circle cx="291" cy="135" r="4" fill="#e6dcb8" opacity=".6" />
      <A c="pass" d={30} l={-9} t="translate(0 84)"><ellipse rx="13" ry="3.4" fill="#cfd8ff" /><A c="blink" d={1}><circle cx="-14" cy="0" r="2" fill="#ff4d4d" /></A></A>
      {far.map(([x, w, h], k) => <g key={k}><rect x={x} y={600 - h} width={w} height={h} fill="#101a42" /><A c="twinkle" d={5 + (k % 4) * 1.7} l={-k}><rect x={x + 4} y={606 - h} width={w - 8} height={h - 12} fill={`url(#${u}w2)`} /></A></g>)}
      {near.map(([x, w, h], k) => <g key={k}><rect x={x} y={640 - h} width={w} height={h} fill="#0a1130" /><A c="twinkle" d={3.5 + (k % 3) * 1.9} l={-k * 1.3}><rect x={x + 5} y={646 - h} width={w - 10} height={h - 12} fill={`url(#${u}w1)`} /></A></g>)}
      <rect x="161" y="290" width="3" height="30" fill="#0a1130" /><A c="blink" d={1.4} t="translate(162.5 288)"><circle r="3.4" fill="#ff3b3b" /></A>
      <rect x="0" y="606" width="360" height="34" fill="#070b1e" />
      {[[612, 'pass', 3.6, 0, 22], [616, 'pass', 5, -2, 14], [621, 'pass', 4.2, -1.3, 18], [612, 'pass', 6, -4, 12]].map(([y, c, d, l, w], k) => <A key={k} c={c} d={d} l={l} t={`translate(0 ${y})`}><rect width={w} height="2.6" rx="1.3" fill="#fff6c9" /><rect x={-3} y="-1" width={w + 6} height="4.6" rx="2" fill="#fff6c9" opacity=".25" /></A>)}
      {[[628, 'passL', 3.2, -1, 20], [632, 'passL', 4.6, -3, 14], [626, 'passL', 5.4, -2, 18]].map(([y, c, d, l, w], k) => <A key={k} c={c} d={d} l={l} t={`translate(0 ${y})`}><rect width={w} height="2.6" rx="1.3" fill="#ff5d5d" /><rect x={-3} y="-1" width={w + 6} height="4.6" rx="2" fill="#ff5d5d" opacity=".25" /></A>)}
    </>
  );
}

/* ---------- 5. Formula 1 ---------- */
function Wheel({ x, y, rad }) {
  return <g transform={`translate(${x} ${y})`}><A c="spinr" d={0.28}><circle r={rad} fill="#15151b" /><circle r={rad * 0.55} fill="#9aa0ad" /><path d={`M${-rad * 0.5} 0 H${rad * 0.5} M0 ${-rad * 0.5} V${rad * 0.5}`} stroke="#15151b" strokeWidth="1.6" /></A></g>;
}
function Car({ body, accent }) {
  return (
    <g>
      <rect x="0" y="2" width="12" height="3.4" rx="1" fill={accent} /><rect x="5" y="4" width="2.4" height="14" fill="#222" />
      <path d="M6 24 L12 15 L38 13 L50 7 L62 7 L68 13 L94 16 L111 22 L111 25 L6 25Z" fill={body} />
      <path d="M40 14 L50 8 L62 8 L66 13Z" fill="#101018" opacity=".35" />
      <circle cx="53" cy="5.5" r="4.4" fill="#ffd23f" /><rect x="49" y="9" width="9" height="3" fill="#111" />
      <rect x="100" y="23" width="16" height="2.6" rx="1" fill={accent} />
      <rect x="20" y="17" width="26" height="3" fill={accent} opacity=".9" />
      <Wheel x={25} y={24} rad={8.5} /><Wheel x={91} y={24} rad={7.5} />
    </g>
  );
}
function Formula({ u }) {
  return (
    <>
      <defs>
        <linearGradient id={`${u}f`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#14082b" /><stop offset=".45" stopColor="#6a1b57" /><stop offset=".62" stopColor="#ff7a3d" /></linearGradient>
        <linearGradient id={`${u}t`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3a3a46" /><stop offset="1" stopColor="#1c1c24" /></linearGradient>
      </defs>
      <rect width="360" height="640" fill={`url(#${u}f)`} />
      <A c="twinkle" d={3.8}><Stars n={16} seed={21} h={200} /></A>
      <circle cx="180" cy="392" r="62" fill="#ffd166" opacity=".9" />
      <rect y="372" width="360" height="22" fill="#ff7a3d" opacity=".0" />
      <A c="scroll360" d={26}>
        {[0, 360].map((o) => <g key={o} transform={`translate(${o} 0)`}>
          <path d="M0 392 L0 352 L28 352 L28 332 L96 332 L96 352 L132 352 L132 322 L214 322 L214 352 L262 352 L262 338 L322 338 L322 356 L360 356 L360 392Z" fill="#12091f" />
          {[[38, 340, '#ff3b6b'], [150, 332, '#3bd1ff'], [284, 344, '#ffd23f']].map(([x, y, c], k) => <rect key={k} x={x} y={y} width="26" height="9" rx="1.5" fill={c} opacity=".9" />)}
          {Array.from({ length: 24 }, (_, k) => <rect key={k} x={4 + k * 15} y={376 + (k % 3)} width="4" height="4" fill={['#ff5d8f', '#ffd23f', '#4cc9f0', '#fff'][k % 4]} opacity=".75" />)}
        </g>)}
      </A>
      <rect y="392" width="360" height="248" fill={`url(#${u}t)`} />
      <rect y="392" width="360" height="9" fill="#fff" /><A c="scroll28" d={0.32}><path d="M0 396.5 H420" stroke="#e5242b" strokeWidth="9" strokeDasharray="14 14" /></A>
      <rect y="606" width="360" height="9" fill="#fff" /><A c="scroll28" d={0.32}><path d="M0 610.5 H420" stroke="#e5242b" strokeWidth="9" strokeDasharray="14 14" /></A>
      <rect y="615" width="360" height="25" fill="#0f2a18" />
      <A c="scroll60" d={0.4}><path d="M0 500 H480" stroke="#fff" strokeWidth="4" strokeDasharray="30 30" opacity=".8" /></A>
      {[[430, 90, 0.7], [470, 120, 0.55], [520, 70, 0.8], [560, 100, 0.6], [585, 60, 0.5], [455, 60, 0.9], [545, 140, 0.65]].map(([y, w, d], k) => <A key={k} c="speed" d={d} l={-k * 0.17} t={`translate(0 ${y})`}><rect width={w} height="1.8" rx=".9" fill="#fff" opacity=".45" /></A>)}
      <A c="shake" d={0.09} t="translate(46 440)"><g transform="scale(1.35)"><Car body="#e5242b" accent="#ffd23f" /></g></A>
      <A c="pass" d={11} l={-4} t="translate(0 524)"><A c="shake" d={0.08}><g transform="scale(1.35)"><Car body="#1e6bff" accent="#9be7ff" /></g></A></A>
      <rect x="95" y="112" width="170" height="36" rx="10" fill="#0c0c12" stroke="#2a2a35" strokeWidth="2" />
      {[0, 1, 2, 3, 4].map((k) => <A key={k} c="lamp" d={6} l={-k * 0.55} t={`translate(${127 + k * 26} 130)`}><circle r="8.5" fill="#ff2b2b" /></A>)}
    </>
  );
}

/* ---------- 6. Parashyut ---------- */
function Chute({ x, y, s, c1, c2, d, l, u, id }) {
  const cp = `${u}cp${id}`;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <defs><clipPath id={cp}><path d="M-46 0 A46 38 0 0 1 46 0 Q23 8 0 0 Q-23 8 -46 0Z" /></clipPath></defs>
      <A c="float" d={d} l={l}>
        <A c="swing" d={d * 0.55}>
          <g clipPath={`url(#${cp})`}><rect x="-48" y="-40" width="96" height="48" fill={c1} /><rect x="-26" y="-40" width="14" height="48" fill={c2} /><rect x="12" y="-40" width="14" height="48" fill={c2} /></g>
          <path d="M-45 2 L0 72 M-15 6 L0 72 M15 6 L0 72 M45 2 L0 72" stroke="#fff" strokeWidth=".9" opacity=".75" />
          <A c="leg" d={0.9} t="translate(-2.5 90)"><path d="M0 0 L-1 16" stroke="#1b1f3a" strokeWidth="4.2" strokeLinecap="round" /></A>
          <A c="leg" d={0.9} l={-0.9} t="translate(2.5 90)"><path d="M0 0 L1 16" stroke="#1b1f3a" strokeWidth="4.2" strokeLinecap="round" /></A>
          <rect x="-5" y="70" width="10" height="21" rx="4.5" fill={c2 === '#fff' ? '#ef476f' : c2} />
          <circle cy="65" r="5.4" fill="#ffd9b3" /><path d="M-5.6 64 A5.6 5.6 0 0 1 5.6 64Z" fill="#222" />
        </A>
      </A>
    </g>
  );
}
function Cloud({ x, s, d, l }) {
  return (
    <A c="up" d={d} l={l} t={`translate(${x} 720)`}>
      <g transform={`scale(${s})`} fill="#fff" opacity=".92"><ellipse cx="0" cy="0" rx="34" ry="12" /><circle cx="-12" cy="-9" r="15" /><circle cx="10" cy="-14" r="18" /><circle cx="26" cy="-5" r="11" /></g>
    </A>
  );
}
function Skydive({ u }) {
  return (
    <>
      <defs>
        <linearGradient id={`${u}k`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1478e6" /><stop offset=".6" stopColor="#6cc0f5" /><stop offset="1" stopColor="#dff4ff" /></linearGradient>
        <radialGradient id={`${u}sun`}><stop offset="0" stopColor="#fff9c4" /><stop offset="1" stopColor="#fff9c4" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="360" height="640" fill={`url(#${u}k)`} />
      <A c="breathe" d={6} t="translate(300 80)"><circle r="70" fill={`url(#${u}sun)`} /><circle r="22" fill="#fffbe0" /></A>
      <A c="zoom" d={14} t="translate(0 0)">
        <g>
          <path d="M-30 640 L-30 585 Q180 548 390 585 L390 640Z" fill="#4caf50" />
          <path d="M20 640 L60 580 L140 576 L110 640Z" fill="#8bc34a" /><path d="M150 640 L170 578 L270 580 L300 640Z" fill="#c9a34a" /><path d="M250 600 Q300 586 350 600 L350 640 L250 640Z" fill="#2e86de" />
          <path d="M80 600 L140 596 L150 612 L80 618Z" fill="#2f9e44" opacity=".7" />
        </g>
      </A>
      {[[40, 1, 13, -2], [150, 0.8, 17, -9], [300, 1.2, 11, -5], [230, 0.7, 15, -12], [90, 0.9, 19, -14], [330, 0.65, 16, -7]].map(([x, s, d, l], k) => <Cloud key={k} x={x} s={s} d={d} l={l} />)}
      {[[60, 9, 0.7], [140, 12, 0.5], [210, 8, 0.9], [300, 14, 0.6], [30, 10, 0.4]].map(([x, h, d], k) => <A key={k} c="up" d={d} l={-k * 0.2} t={`translate(${x} 700)`}><rect width="1.6" height={h * 4} rx=".8" fill="#fff" opacity=".4" /></A>)}
      <Chute x={78} y={170} s={1} c1="#ff4d6d" c2="#fff" d={6} l={0} u={u} id="a" />
      <Chute x={286} y={330} s={0.8} c1="#ffd23f" c2="#2d6cdf" d={7} l={-3} u={u} id="b" />
      <Chute x={112} y={470} s={0.6} c1="#7ae582" c2="#0b6e4f" d={5} l={-2} u={u} id="c" />
      <A c="float" d={3} l={-1} t="translate(236 190)">
        <g fill="none" stroke="#ef476f" strokeWidth="5" strokeLinecap="round"><path d="M0 -6 L0 14" /><path d="M0 -2 L-20 -12 M0 -2 L20 -12" /><path d="M0 14 L-13 30 M0 14 L13 30" /></g>
        <circle cy="-13" r="6" fill="#ffd9b3" /><path d="M-6.2 -14 A6.2 6.2 0 0 1 6.2 -14Z" fill="#222" />
      </A>
    </>
  );
}

/* ---------- 7. Shar va tog'lar ---------- */
function Balloon({ x, s, c1, c2, d, l, u, id }) {
  const cp = `${u}bl${id}`;
  return (
    <A c="up" d={d} l={l} t={`translate(${x} 720)`}>
      <g transform={`scale(${s})`}>
      <defs><clipPath id={cp}><path d="M0 -62 C40 -62 42 -10 15 24 L-15 24 C-42 -10 -40 -62 0 -62Z" /></clipPath></defs>
      <A c="float" d={5} l={-id.length}>
        <g clipPath={`url(#${cp})`}><rect x="-44" y="-64" width="88" height="90" fill={c1} /><rect x="-30" y="-64" width="15" height="90" fill={c2} /><rect x="-7" y="-64" width="14" height="90" fill={c2} /><rect x="15" y="-64" width="15" height="90" fill={c2} /></g>
        <path d="M-14 24 L-8 42 M14 24 L8 42" stroke="#5a3b1e" strokeWidth="1.5" />
        <rect x="-9" y="42" width="18" height="13" rx="2" fill="#8a5a2b" />
        <A c="flick" d={0.3} t="translate(0 26)"><path d="M-4 0 Q0 12 4 0Z" fill="#ffb703" /></A>
      </A>
      </g>
    </A>
  );
}
function Balloons({ u }) {
  return (
    <>
      <defs>
        <linearGradient id={`${u}r`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3a1c71" /><stop offset=".45" stopColor="#d76d77" /><stop offset=".75" stopColor="#ffaf7b" /><stop offset="1" stopColor="#ffd9a0" /></linearGradient>
        <radialGradient id={`${u}rs`}><stop offset="0" stopColor="#fff1c9" stopOpacity=".85" /><stop offset="1" stopColor="#fff1c9" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="360" height="640" fill={`url(#${u}r)`} />
      <A c="twinkle" d={4}><Stars n={14} seed={31} h={150} /></A>
      <A c="sun" d={16} t="translate(180 440)"><circle r="130" fill={`url(#${u}rs)`} /><circle r="62" fill="#fff4d2" /></A>
      <path d="M0 470 L60 402 L110 452 L172 384 L242 462 L300 412 L360 452 V640 H0Z" fill="#8a4f8f" opacity=".85" />
      <A c="drift" d={15}><ellipse cx="180" cy="500" rx="190" ry="13" fill="#fff" opacity=".2" /></A>
      <path d="M0 520 L50 470 L100 510 L160 450 L230 512 L290 468 L360 506 V640 H0Z" fill="#53307a" />
      <A c="drift" d={19} l={-6}><ellipse cx="180" cy="548" rx="200" ry="12" fill="#fff" opacity=".18" /></A>
      <path d="M0 580 L40 540 L90 574 L150 536 L210 576 L270 540 L330 570 L360 552 V640 H0Z" fill="#2a1544" />
      {[22, 52, 300, 332, 190, 235].map((x, k) => <g key={k} transform={`translate(${x} ${628 - (k % 2) * 6})`}><path d="M0 -44 L11 -22 L5 -22 L14 -2 L-14 -2 L-5 -22 L-11 -22Z" fill="#150a26" /></g>)}
      <Balloon x={60} s={0.85} c1="#ff4d6d" c2="#ffd23f" d={46} l={-8} u={u} id="a" />
      <Balloon x={290} s={1.15} c1="#3a86ff" c2="#fff" d={58} l={-30} u={u} id="bb" />
      <Balloon x={170} s={0.7} c1="#06d6a0" c2="#fff1c9" d={52} l={-42} u={u} id="ccc" />
      <Balloon x={250} s={0.55} c1="#f72585" c2="#ffd6e8" d={64} l={-18} u={u} id="dddd" />
      {[[110, 120, 24, -4], [200, 170, 30, -14], [60, 230, 36, -20]].map(([x, y, d, l], k) => <A key={k} c={k % 2 ? 'passL' : 'pass'} d={d} l={l} t={`translate(${x - 180} ${y})`}><A c="flap" d={0.5}><path d="M-10 0 Q-5 -7 0 0 Q5 -7 10 0" stroke="#3a1c4a" strokeWidth="2.2" fill="none" strokeLinecap="round" /></A></A>)}
    </>
  );
}

/* ---------- 8. Shimol nuri ---------- */
function Aurora({ u }) {
  return (
    <>
      <defs>
        <linearGradient id={`${u}a`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#020a1a" /><stop offset=".6" stopColor="#06304f" /><stop offset="1" stopColor="#0b4a58" /></linearGradient>
        <linearGradient id={`${u}g1`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#38ef7d" stopOpacity="0" /><stop offset=".45" stopColor="#38ef7d" stopOpacity=".85" /><stop offset="1" stopColor="#11998e" stopOpacity="0" /></linearGradient>
        <linearGradient id={`${u}g2`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#a855f7" stopOpacity="0" /><stop offset=".5" stopColor="#c084fc" stopOpacity=".8" /><stop offset="1" stopColor="#6366f1" stopOpacity="0" /></linearGradient>
        <linearGradient id={`${u}g3`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#22d3ee" stopOpacity="0" /><stop offset=".5" stopColor="#67e8f9" stopOpacity=".7" /><stop offset="1" stopColor="#0ea5e9" stopOpacity="0" /></linearGradient>
      </defs>
      <rect width="360" height="640" fill={`url(#${u}a)`} />
      <A c="twinkle" d={3.2}><Stars n={26} seed={51} h={360} /></A>
      <A c="aur" d={9}><path d="M-20 250 C60 90 120 300 200 140 S320 190 380 100 L380 340 C300 390 240 230 160 360 S40 300 -20 390Z" fill={`url(#${u}g1)`} /></A>
      <A c="aur" d={12} l={-4}><path d="M-20 300 C70 180 130 330 210 210 S330 250 380 190 L380 400 C310 430 250 300 170 410 S50 360 -20 440Z" fill={`url(#${u}g2)`} /></A>
      <A c="aur" d={15} l={-7}><path d="M-20 200 C50 120 140 240 220 110 S330 150 380 80 L380 290 C300 330 220 200 150 300 S40 250 -20 330Z" fill={`url(#${u}g3)`} /></A>
      <A c="shoot" d={10} l={-3} t="translate(320 50)"><line x1="0" y1="0" x2="46" y2="-30" stroke="#fff" strokeWidth="2" strokeLinecap="round" /></A>
      <path d="M0 520 L70 400 L120 470 L190 370 L260 480 L320 410 L360 470 V640 H0Z" fill="#0b2a47" />
      <path d="M70 400 L52 428 L66 424 L78 436 L84 420Z M190 370 L168 408 L184 402 L196 416 L206 400Z M320 410 L304 436 L318 430 L328 440Z" fill="#cfe8ff" opacity=".85" />
      <path d="M0 560 Q90 530 180 556 T360 540 V640 H0Z" fill="#0d3250" />
      <g transform="translate(262 590)"><rect x="-22" y="-26" width="44" height="30" fill="#2a1a12" /><path d="M-28 -26 L0 -48 L28 -26Z" fill="#15090a" /><A c="twinkle" d={2.6}><rect x="-8" y="-20" width="12" height="12" fill="#ffd166" /></A><rect x="12" y="-46" width="6" height="14" fill="#15090a" /></g>
      {[0, 1, 2, 3].map((k) => <A key={k} c="rise" d={6} l={-k * 1.5} t="translate(277 546)"><circle r={4 + k} fill="#c9d6e2" opacity=".6" /></A>)}
      {[12, 40, 74, 110, 150, 188, 214, 300, 330, 350].map((x, k) => <A key={k} c="sway" d={4 + (k % 3)} l={-k * 0.6} t={`translate(${x} 640)`}><g transform={`scale(${0.9 + (k % 3) * 0.25})`}><path d="M0 -74 L13 -48 L6 -48 L16 -26 L8 -26 L20 0 L-20 0 L-8 -26 L-16 -26 L-6 -48 L-13 -48Z" fill="#04111f" /><path d="M0 -74 L5 -64 L-5 -64Z" fill="#cfe8ff" opacity=".7" /></g></A>)}
      {Array.from({ length: 22 }, (_, k) => <A key={k} c="fall" d={8 + r(k) * 8} l={-r(k + 3) * 14} t={`translate(${Math.round(r(k * 3 + 2) * 340)} -20)`}><circle r={1.2 + r(k + 8) * 2.2} fill="#fff" opacity=".85" /></A>)}
    </>
  );
}

const SCENES = [Ocean, Space, Savanna, City, Formula, Skydive, Balloons, Aurora];

export default function Scene({ theme }) {
  const u = `s${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const Comp = SCENES[Math.abs(theme) % SCENES.length];
  return (
    <svg className="rs-svg" viewBox="0 0 360 640" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <Comp u={u} />
    </svg>
  );
}
