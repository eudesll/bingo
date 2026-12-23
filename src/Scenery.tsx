import { memo, type CSSProperties, type ReactNode } from 'react'
import { range, type ThemeId } from './bingo'

/** Sequência fixa: o cenário é desenhado sempre igual. */
const noise = (i: number, k = 1) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x) }
const stars = (n: number, h: number, fill = '#fff') => range(n).map(i => (
  <circle key={i} className="twinkle" style={{ animationDelay: `${-noise(i, 4) * 5}s` }} cx={noise(i) * 1600} cy={noise(i, 2) * h} r={0.8 + noise(i, 3) * 1.8} fill={fill} />
))

function Pine({ x, y, s, c }: { x: number; y: number; s: number; c: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-7" y="-20" width="14" height="24" fill="#2c1a12" />
      {[[0, 74], [-42, 60], [-82, 44]].map(([dy, w]) => (
        <g key={dy} transform={`translate(0 ${dy})`}>
          <path d={`M0 -88 Q${w * 0.35} -40 ${w} -14 Q${w * 0.5} -6 0 -10 Q${-w * 0.5} -6 ${-w} -14 Q${-w * 0.35} -40 0 -88`} fill={c} />
          <path d={`M0 -88 Q${w * 0.2} -58 ${w * 0.5} -38 Q${w * 0.2} -44 ${w * 0.06} -34 Q${-w * 0.16} -46 ${-w * 0.44} -34 Q${-w * 0.2} -58 0 -88`} fill="#d9ecf3" opacity=".85" />
        </g>
      ))}
    </g>
  )
}

function Natal() {
  return (
    <>
      <defs><radialGradient id="nm"><stop offset="0" stopColor="#fff8dc" stopOpacity=".5" /><stop offset="1" stopColor="#fff8dc" stopOpacity="0" /></radialGradient>
        <linearGradient id="ns" x2="0" y2="1"><stop offset="0" stopColor="#0a3b43" /><stop offset=".6" stopColor="#12584f" /><stop offset="1" stopColor="#1c6c5c" /></linearGradient></defs>
      <rect width="1600" height="900" fill="url(#ns)" />
      {stars(90, 520)}
      <circle cx="1130" cy="180" r="190" fill="url(#nm)" /><circle cx="1130" cy="180" r="58" fill="#fff6dc" /><circle cx="1112" cy="168" r="10" fill="#eadfbd" /><circle cx="1146" cy="196" r="14" fill="#eadfbd" />
      <path d="M0 640 Q210 500 430 610 T860 590 T1260 600 T1600 540 V900 H0Z" fill="#1f6a66" />
      {range(26).map(i => <Pine key={i} x={i * 64 + noise(i) * 30} y={650 + noise(i, 2) * 26} s={0.5 + noise(i, 3) * 0.25} c="#0d4a40" />)}
      <path d="M0 720 Q300 600 640 700 T1240 690 T1600 660 V900 H0Z" fill="#5f9fa3" />
      <g transform="translate(330 668)">
        <path className="smoke" d="M58 -120 q-14 -22 4 -40 t0 -42" stroke="#cfe3e6" strokeWidth="9" strokeLinecap="round" fill="none" opacity=".35" />
        <rect x="46" y="-116" width="22" height="50" fill="#6d3022" /><rect x="-80" y="-58" width="160" height="72" fill="#6b3420" />
        {[0, 1, 2].map(i => <rect key={i} x="-80" y={-42 + i * 20} width="160" height="3" fill="#4b2114" />)}
        <path d="M-102 -50 L0 -128 L102 -50 L88 -44 L0 -108 L-88 -44Z" fill="#eaf6fa" />
        <rect x="-16" y="-36" width="32" height="50" rx="3" fill="#3d180f" />
        {[-62, 34].map(x => <g key={x}><rect className="glow" x={x} y="-36" width="28" height="26" fill="#ffd36b" /><path d={`M${x + 14} -36v26M${x} -23h28`} stroke="#4b2114" strokeWidth="3" /></g>)}
      </g>
      <Pine x={120} y={770} s={1.7} c="#0c5a3f" /><Pine x={505} y={742} s={1} c="#0f6446" /><Pine x={1490} y={770} s={1.8} c="#0c5a3f" /><Pine x={1290} y={748} s={1.15} c="#0f6446" />
      <path d="M0 800 Q260 716 620 790 T1230 776 T1600 760 V900 H0Z" fill="#a9cfd3" /><path d="M0 850 Q420 780 830 846 T1600 820 V900 H0Z" fill="#d6eaec" />
    </>
  )
}

function Balloon({ x, y, s, a, b, d }: { x: number; y: number; s: number; a: string; b: string; d: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}><g className="float" style={{ animationDelay: `${d}s` }}>
      <circle r="95" fill="#ffb03b" opacity=".13" />
      <path d="M0 -70 L48 -14 L30 48 H-30 L-48 -14Z" fill={a} /><path d="M0 -70 L18 -14 L12 48 H-12 L-18 -14Z" fill={b} /><path d="M-48 -14 L-18 -14 L-12 48 H-30Z" fill="#000" opacity=".16" />
      <rect x="-15" y="48" width="30" height="7" fill="#5b2a12" /><path className="flame" d="M0 74 Q-12 62 0 50 Q12 62 0 74" fill="#ffe27a" />
      {[-24, 0, 24].map(k => <path key={k} d={`M${k} ${k ? 48 : 55} q4 14 -2 26`} stroke={k ? a : b} strokeWidth="3" fill="none" />)}
    </g></g>
  )
}
function Arraial() {
  const flag = ['#ff5a3c', '#ffd23f', '#2ec4b6', '#ff8fb1', '#7aa8ff']
  return (
    <>
      <defs><linearGradient id="as" x2="0" y2="1"><stop offset="0" stopColor="#1a0d38" /><stop offset=".62" stopColor="#4b2169" /><stop offset="1" stopColor="#a1443f" /></linearGradient>
        <radialGradient id="af"><stop offset="0" stopColor="#ffb347" stopOpacity=".75" /><stop offset="1" stopColor="#ff6a1f" stopOpacity="0" /></radialGradient></defs>
      <rect width="1600" height="900" fill="url(#as)" />
      {stars(110, 560, '#ffeccb')}
      {[[330, 150, 40], [820, 110, 26]].map(([y0, sag, k], row) => range(k).map(i => {
        const t = (i + 0.5) / k, x = t * 1600, y = (row ? 185 : 250) + sag * (1 - (2 * t - 1) ** 2) * (row ? 0.35 : 0.55)
        return <path key={`${y0}${i}`} className="sway" style={{ animationDelay: `${-noise(i, row + 1) * 3}s` }} d={`M${x - 14} ${y} h28 v40 l-14 -13 l-14 13z`} fill={flag[(i + row) % 5]} opacity={row ? 0.45 : 0.75} />
      }))}
      <Balloon x={210} y={420} s={1.15} a="#e63946" b="#ffd23f" d={0} /><Balloon x={1400} y={350} s={1.3} a="#2a9d8f" b="#ffe9a8" d={-3} /><Balloon x={1160} y={480} s={0.7} a="#f77f00" b="#ffe9a8" d={-5} /><Balloon x={480} y={330} s={0.6} a="#8f5bff" b="#ffd23f" d={-2} />
      <path d="M0 700 Q240 600 520 690 T1060 670 T1600 640 V900 H0Z" fill="#2c1344" />
      <g transform="translate(1330 690)"><path d="M-70 0 V-92 L-22 -132 L26 -92 V0Z" fill="#f3e2c7" /><path d="M26 0 V-150 L52 -196 L78 -150 V0Z" fill="#e9d3b2" /><path d="M-82 -88 L-22 -140 L38 -88 L26 -84 L-22 -126 L-70 -84Z" fill="#b5452c" /><path d="M20 -148 L52 -204 L84 -148Z" fill="#b5452c" /><path d="M52 -232v30M43 -221h18" stroke="#ffd98a" strokeWidth="4" /><path d="M-38 0 v-38 a16 16 0 0 1 32 0 V0Z" fill="#5a2514" /><circle className="glow" cx="-22" cy="-88" r="10" fill="#ffd36b" /><path className="glow" d="M44 -96 v-18 a8 8 0 0 1 16 0 v18Z" fill="#ffd36b" /></g>
      {[-1, 1].map(d => <g key={d} transform={`translate(${d < 0 ? 545 : 1130} 720)`}>{range(3).map(i => <g key={i} transform={`translate(${i * 34 * d} 0)`}><path d="M0 0 Q4 -70 0 -128" stroke="#5f8a2c" strokeWidth="6" fill="none" />{[-1, 1].map(s => [30, 62, 92].map(h => <path key={`${s}${h}`} d={`M0 ${-h} q${s * 20} -34 ${s * 40} -6 q${s * -22} -8 ${s * -40} 6`} fill="#7aa83a" />))}<path d="M-5 -128 q5 -30 10 0z" fill="#e9c15a" /></g>)}</g>)}
      <path d="M0 780 Q400 710 800 770 T1600 740 V900 H0Z" fill="#1d0b2c" />
      <g transform="translate(270 800)">
        <circle className="glow" r="260" cy="-60" fill="url(#af)" />
        {[[-1, '#ff5a1f', 1.25], [1, '#ff9b2e', 0.95], [-1, '#ffe07a', 0.55]].map(([d, c, s], i) => <path key={i} className="flame" style={{ animationDelay: `${i * -0.35}s` }} fill={c as string} transform={`scale(${(d as number) * (s as number)} ${s})`} d="M0 0 C-86 -6 -66 -84 -34 -112 C-34 -84 -18 -80 -14 -100 C-10 -140 6 -160 10 -190 C44 -150 34 -118 42 -96 C52 -106 54 -118 52 -128 C84 -84 84 -6 0 0Z" />)}
        {[[-1, 14], [1, 14], [-1, -8], [1, -8]].map(([d, y], i) => <rect key={i} x="-92" y="-10" width="184" height="22" rx="10" fill={i % 2 ? '#7a4522' : '#5c3016'} transform={`translate(0 ${y}) rotate(${d * 13})`} />)}
      </g>
    </>
  )
}

function Palm({ x, y, s, lean }: { x: number; y: number; s: number; lean: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s * lean} ${s})`}>
      <path d="M-20 0 Q-6 -210 92 -400 L112 -392 Q34 -210 22 0Z" fill="#6d4526" />
      {range(13).map(i => { const t = i / 13; return <path key={i} d={`M${-17 + t * t * 105} ${-t * 385} q17 9 ${36 - t * 14} -2`} stroke="#472a14" strokeWidth="4" fill="none" /> })}
      <g transform="translate(102 -396)"><g className="palm">
        {[-168, -140, -108, -72, -38, -8, 22, 196].map((a, i) => (
          <g key={a} transform={`rotate(${a})`}>
            <path d="M0 0 Q90 -46 214 26 Q196 34 190 26 Q184 42 168 26 Q160 46 142 24 Q132 44 114 20 Q102 40 84 14 Q70 30 54 8 Q30 14 0 0" fill={i % 2 ? '#0f7a4a' : '#17995a'} /><path d="M0 0 Q90 -42 210 26" stroke="#0a5a38" strokeWidth="3" fill="none" />
          </g>
        ))}
        {[[-10, 12], [12, 16], [2, 26]].map(([cx, cy]) => <circle key={cx} cx={cx} cy={cy} r="14" fill="#5a3216" stroke="#3a1e0b" strokeWidth="2" />)}
      </g></g>
    </g>
  )
}
function Tropical() {
  return (
    <>
      <defs><linearGradient id="ts" x2="0" y2="1"><stop offset="0" stopColor="#0a4a6b" /><stop offset=".45" stopColor="#26818f" /><stop offset=".78" stopColor="#f59d62" /><stop offset="1" stopColor="#ffcf7a" /></linearGradient>
        <linearGradient id="tw" x2="0" y2="1"><stop offset="0" stopColor="#3aa9a6" /><stop offset="1" stopColor="#086079" /></linearGradient>
        <radialGradient id="tg"><stop offset="0" stopColor="#fff0a8" stopOpacity=".9" /><stop offset="1" stopColor="#ffb45e" stopOpacity="0" /></radialGradient></defs>
      <rect width="1600" height="610" fill="url(#ts)" />
      <circle cx="800" cy="520" r="430" fill="url(#tg)" /><circle cx="800" cy="540" r="150" fill="#fff2b8" />
      {[[330, 190, 1.2], [1180, 130, 1], [980, 270, 0.7], [560, 120, 0.7]].map(([x, y, s]) => <g key={x} className="float" opacity=".7" fill="#ffe6cf"><path transform={`translate(${x} ${y}) scale(${s})`} d="M-90 20 a26 26 0 0 1 26 -30 a40 40 0 0 1 72 -10 a32 32 0 0 1 56 16 a22 22 0 0 1 20 24z" /></g>)}
      {[[610, 330], [670, 300], [1050, 340]].map(([x, y]) => <path key={x} d={`M${x} ${y} q12 -14 22 0 q12 -14 22 0`} stroke="#123c4d" strokeWidth="4" fill="none" strokeLinecap="round" />)}
      <path d="M1130 610 Q1230 500 1330 560 T1600 520 V610Z" fill="#2d7f80" /><path d="M0 610 V560 Q130 510 260 610Z" fill="#2d7f80" />
      <rect y="606" width="1600" height="200" fill="url(#tw)" />
      {range(34).map(i => { const y = 616 + noise(i) * 120, near = 1 - Math.abs(noise(i, 2) - 0.5); return <rect key={i} className="twinkle" style={{ animationDelay: `${-noise(i, 3) * 5}s` }} x={(i % 2 ? 800 + (noise(i, 2) - 0.5) * 320 : noise(i, 2) * 1600) - 40} y={y} width={40 + near * 60} height="4" rx="2" fill="#fff3c4" opacity=".6" /> })}
      <g className="boat"><path d="M1010 640 h92 l-16 24 h-62z" fill="#fff7ea" /><path d="M1054 636 V540 L1104 626Z" fill="#ff6b57" /><path d="M1046 632 V562 L1012 626Z" fill="#fff7ea" /></g>
      <path className="wave" d={`M-80 740 ${range(12).map(() => 'q38 -20 76 0 t76 0').join(' ')} V900 H-80Z`} fill="#bff0e6" opacity=".8" />
      <path d="M0 790 Q360 730 800 772 T1600 748 V900 H0Z" fill="#f1c886" /><path d="M0 840 Q500 790 960 836 T1600 810 V900 H0Z" fill="#e3b06b" />
      <Palm x={150} y={850} s={1.25} lean={1} /><Palm x={50} y={870} s={0.85} lean={1} /><Palm x={1470} y={840} s={1.2} lean={-1} />
      <g transform="translate(470 812)"><path d="M0 0 L-24 -96" stroke="#fff7ea" strokeWidth="6" /><g transform="translate(-26 -100) rotate(-14)">{range(6).map(i => <path key={i} d={`M0 -34 Q${-100 + i * 33} -20 ${-90 + i * 30} 12 Q${-75 + i * 30} 2 ${-60 + i * 30} 12 Q${-66 + i * 33} -20 0 -34`} fill={i % 2 ? '#fff7ea' : '#ef4e4e'} />)}</g></g>
      <path d="M1150 838 l7 15 16 2 -12 11 3 16 -14 -8 -14 8 3 -16 -12 -11 16 -2z" fill="#ff7a59" />
    </>
  )
}

function Mask({ x, y, s, r }: { x: number; y: number; s: number; r: number }) {
  const f = ['#ff3d9a', '#ffd23f', '#22d3b6', '#8f6bff', '#ff7a2f']
  return (
    <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
      {range(11).map(i => { const a = -75 + i * 15; return <g key={a} transform={`rotate(${a})`}><g className="sway"><path d="M0 -30 C-46 -120 -34 -220 0 -262 C34 -220 46 -120 0 -30" fill={f[i % 5]} /><path d="M0 -40 V-240" stroke="#fff" strokeOpacity=".45" strokeWidth="3" /><ellipse cy="-214" rx="13" ry="20" fill="#2a0b45" /><ellipse cy="-214" rx="6" ry="10" fill="#ffe27a" /></g></g> })}
      <path d="M0 -34 C54 -66 128 -58 146 -24 C146 38 92 66 44 44 C22 34 12 20 0 20 C-12 20 -22 34 -44 44 C-92 66 -146 38 -146 -24 C-128 -58 -54 -66 0 -34Z" fill="#7a1fd1" stroke="#ffd23f" strokeWidth="8" />
      {[-1, 1].map(d => <path key={d} d={`M${d * 26} 2 Q${d * 62} -38 ${d * 108} -8 Q${d * 74} 30 ${d * 26} 2Z`} fill="#1a0630" stroke="#ff8fd0" strokeWidth="5" />)}
      <path d="M0 -58 l14 20 -14 20 -14 -20z" fill="#22d3b6" stroke="#ffd23f" strokeWidth="4" />
    </g>
  )
}
function Carnaval() {
  const c = ['#ffd23f', '#ff4f9a', '#3ee0c5', '#a58bff']
  return (
    <>
      <defs><linearGradient id="cs" x2="0" y2="1"><stop offset="0" stopColor="#2c0a4f" /><stop offset=".7" stopColor="#8a1466" /><stop offset="1" stopColor="#e8513f" /></linearGradient></defs>
      <rect width="1600" height="900" fill="url(#cs)" />
      {range(8).map(i => <path key={i} className="beam" style={{ animationDelay: `${i * -1.1}s` }} d={`M${200 + i * 171} 760 L${i * 230 - 120} -40 h150Z`} fill={c[i % 4]} opacity=".13" />)}
      {[[300, 210, 100], [1290, 190, 120], [980, 120, 70], [600, 130, 64]].map(([x, y, r], k) => <g key={x} className="burst" style={{ animationDelay: `${k * -1.3}s`, transformOrigin: `${x}px ${y}px` }}>{range(18).map(i => { const a = (i / 18) * Math.PI * 2; return <path key={i} d={`M${x + Math.cos(a) * r * 0.35} ${y + Math.sin(a) * r * 0.35}L${x + Math.cos(a) * r} ${y + Math.sin(a) * r}`} stroke={c[(i + k) % 4]} strokeWidth="5" strokeLinecap="round" strokeDasharray="22 9" /> })}</g>)}
      <path d="M0 640 q90 -90 170 -20 q80 -210 190 -30 q120 -60 220 60 H1010 q110 -140 230 -40 q90 -150 190 10 q90 -60 170 0 V900 H0Z" fill="#4b0f5a" />
      <g fill="#f6dfe9">{[0, 1].map(row => range(23).map(i => <path key={`${row}${i}`} fillRule="evenodd" d={`M${i * 72 - 20} ${row ? 726 : 640} h72 v${row ? 110 : 88} h-72z M${i * 72 - 6} ${row ? 836 : 728} v${row ? -62 : -44} a22 22 0 0 1 44 0 v${row ? 62 : 44}z`} opacity={row ? 0.95 : 0.85} />))}</g>
      <rect y="630" width="1600" height="12" fill="#ffd98a" /><rect y="720" width="1600" height="9" fill="#e7b9cf" />
      <path d="M0 836 H1600 V900 H0Z" fill="#3a0c4a" />
      {range(70).map(i => <rect key={i} x={noise(i) * 1600} y={842 + noise(i, 2) * 54} width="11" height="7" fill={c[i % 4]} transform={`rotate(${noise(i, 3) * 90} ${noise(i) * 1600} ${842 + noise(i, 2) * 54})`} />)}
      <Mask x={210} y={700} s={1.15} r={-10} /><Mask x={1420} y={700} s={1.05} r={10} />
    </>
  )
}

function Classico() {
  const curtain = (d: number) => (
    <g transform={d > 0 ? '' : 'translate(1600 0) scale(-1 1)'}>
      {range(7).map(i => <path key={i} d={`M${i * 48} 0 h50 Q${i * 46 + 60} 420 ${i * 34 + 40} 620 T${i * 40 + 50} 860 h-46 T${i * 34} 620 Q${i * 46 + 6} 420 ${i * 48} 0`} fill={i % 2 ? '#7c1024' : '#a6182f'} />)}
      <path d="M-10 596 Q130 640 262 600 L258 628 Q130 668 -10 626Z" fill="#e8c06a" /><circle cx="254" cy="614" r="15" fill="#f6dc98" /><path d="M246 628 h16 l6 58 h-28z" fill="#e8c06a" />
    </g>
  )
  return (
    <>
      <defs><radialGradient id="kb" cy=".45"><stop offset="0" stopColor="#7a2334" /><stop offset="1" stopColor="#1d050b" /></radialGradient><linearGradient id="kf" x2="0" y2="1"><stop offset="0" stopColor="#a8642e" /><stop offset="1" stopColor="#4c2410" /></linearGradient>
        <linearGradient id="kl" x2="0" y2="1"><stop offset="0" stopColor="#fff1c4" stopOpacity=".5" /><stop offset="1" stopColor="#fff1c4" stopOpacity="0" /></linearGradient></defs>
      <rect width="1600" height="900" fill="url(#kb)" />
      {range(9).map(i => range(5).map(j => <path key={`${i}${j}`} d={`M${i * 190 + (j % 2) * 95} ${90 + j * 130} l26 40 -26 40 -26 -40z`} fill="none" stroke="#e8c06a" strokeOpacity=".16" strokeWidth="3" />))}
      <g transform="translate(800 0)">
        <path d="M0 0 V120" stroke="#e8c06a" strokeWidth="6" />
        {[[210, 190], [130, 140]].map(([w, y]) => <g key={w}><path d={`M${-w} ${y} Q0 ${y + 80} ${w} ${y}`} stroke="#e8c06a" strokeWidth="7" fill="none" />{range(7).map(i => { const t = i / 3 - 1, x = t * w, yy = y + 40 * (1 - t * t); return <g key={i}><circle className="glow" cx={x} cy={yy - 26} r="24" fill="#ffdf94" opacity=".35" /><path d={`M${x} ${yy - 40} q9 14 0 22 q-9 -8 0 -22`} fill="#fff3c8" /><rect x={x - 4} y={yy - 18} width="8" height="18" fill="#fff8e6" /><path d={`M${x} ${yy + 6} l6 12 -6 12 -6 -12z`} fill="#e6f4ff" opacity=".85" /></g> })}</g>)}
      </g>
      {[[420, 700], [1180, 900]].map(([x, t]) => <path key={x} className="beam" d={`M${x - 16} 0 h32 L${t + 260} 800 h-520Z`} fill="url(#kl)" opacity=".5" />)}
      <path d="M0 760 H1600 V900 H0Z" fill="url(#kf)" />{range(21).map(i => <path key={i} d={`M${800 + (i - 10) * 90} 760 L${800 + (i - 10) * 160} 900`} stroke="#3a1a0b" strokeOpacity=".5" strokeWidth="3" />)}
      <rect y="752" width="1600" height="12" fill="#e8c06a" />
      {range(24).map(i => <circle key={i} className="twinkle" style={{ animationDelay: `${(i % 3) * -1}s` }} cx={34 + i * 67} cy="758" r="11" fill="#fff0b8" />)}
      {curtain(1)}{curtain(-1)}
    </>
  )
}

const SCENES: Record<ThemeId, () => ReactNode> = { natal: Natal, arraial: Arraial, tropical: Tropical, carnaval: Carnaval, classico: Classico }
export const Scenery = memo(function Scenery({ theme, mini }: { theme: ThemeId; mini?: boolean }) {
  const Scene = SCENES[theme]
  return <svg className={mini ? 'scenery mini' : 'scenery'} viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden><Scene /></svg>
})

const COLORS: Record<ThemeId, string[]> = {
  natal: ['#ff4d4d', '#ffd35c', '#56e08c', '#5cb8ff'], arraial: ['#ff5a3c', '#ffd23f', '#2ec4b6', '#ff8fb1', '#7aa8ff'],
  tropical: ['#ff5f7a', '#ffd45e', '#ff8a4c', '#fff3e0'], carnaval: ['#ffd23f', '#ff4f9a', '#3ee0c5', '#a58bff'], classico: ['#e8c06a'],
}
function Piece({ theme, c, i }: { theme: ThemeId; c: string; i: number }) {
  if (theme === 'arraial') return <svg viewBox="0 0 40 52"><path d="M1 0H39V50L20 34 1 50Z" fill={c} /><path d="M1 0H39V7H1Z" fill="#0003" /></svg>
  if (theme === 'tropical') return i % 2
    ? <svg viewBox="0 0 40 52"><path d="M20 0 C44 14 36 40 20 52 C4 40 -4 14 20 0" fill="#149455" /><path d="M20 2V48M20 16l10 -6M20 16l-10 -6M20 28l11 -6M20 28l-11 -6" stroke="#0a6038" strokeWidth="2" /></svg>
    : <svg viewBox="-26 -26 52 52">{range(5).map(k => <ellipse key={k} cy="-14" rx="10" ry="13" fill={c} transform={`rotate(${k * 72})`} />)}<circle r="6" fill="#b3202f" /><path d="M0 0 L9 -12" stroke="#ffe27a" strokeWidth="4" strokeLinecap="round" /></svg>
  if (theme === 'carnaval') return <svg viewBox="0 0 40 130" style={{ height: 60 + noise(i) * 60 }} preserveAspectRatio="none"><path d="M20 0 q26 13 0 26 t0 26 t0 26 t0 26 t0 26" stroke={c} strokeWidth="8" fill="none" strokeLinecap="round" /></svg>
  if (theme === 'classico') return <svg viewBox="0 0 40 60"><circle cx="20" cy="7" r="7" fill="#f6dc98" /><path d="M11 14h18l5 42H6z" fill={c} /><path d="M14 18l-3 38M20 18v38M26 18l3 38" stroke="#9a6d22" strokeWidth="2" /></svg>
  return <b />
}

/** Enfeite do alto da tela, próprio de cada tema. As peças reagem a cada bola sorteada. */
export function Garland({ theme, flash = 0, color, party }: { theme: ThemeId; flash?: number; color?: string; party?: boolean }) {
  const spans = theme === 'classico' ? 6 : 3, count = { natal: 27, arraial: 30, tropical: 24, carnaval: 21, classico: 5 }[theme]
  const curve = range(spans).map(s => `${s ? '' : 'M0 12 '}Q${((s + 0.5) / spans) * 1000} 72 ${((s + 1) / spans) * 1000} 12`).join(' ')
  const colors = COLORS[theme]
  return (
    <div className={`garland g-${theme} ${party ? 'party' : ''}`} aria-hidden style={{ '--flash': color } as CSSProperties}>
      <svg className="string" viewBox="0 0 1000 80" preserveAspectRatio="none">
        {theme === 'classico' ? range(spans).map(s => <path key={s} className="swag" d={`M${(s / spans) * 1000} 0 H${((s + 1) / spans) * 1000} Q${((s + 0.5) / spans) * 1000} 118 ${(s / spans) * 1000} 0`} />) : <path d={curve} />}
      </svg>
      {range(count).map(i => {
        const x = theme === 'classico' ? (i + 1) / spans : (i + 0.5) / count, u = (x * spans) % 1
        return (
          <i key={`${i}-${flash}`} className={flash ? 'flash' : ''} style={{ left: `${x * 100}%`, top: theme === 'classico' ? 0 : 12 + 30 * (1 - (u * 2 - 1) ** 2), '--b': colors[(i + Math.floor(i / 9)) % colors.length], '--i': i } as CSSProperties}>
            <Piece theme={theme} c={colors[(i + Math.floor(i / 9)) % colors.length]} i={i} />
          </i>
        )
      })}
    </div>
  )
}
