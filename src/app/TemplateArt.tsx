import type { ReactNode } from 'react';
import type { Category, Template } from '../lib/types';
import '../art.css';

/**
 * Symbolic template illustrations: one family of flat, minimal scenes.
 * Each category has a pastel panel, a soft circle and 2–3 tints of one hue;
 * each template adds a glyph that shows what the solution does. No text inside images.
 */
type P = { bg: string; soft: string; tint: string; mid: string; main: string; deep: string };
export const artPalette: Record<Category, P> = {
  assistant: { bg: '#EAF1FD', soft: '#D8E5FB', tint: '#BCD2F8', mid: '#7EA7F2', main: '#2563EB', deep: '#1E3A8A' },
  automation: { bg: '#EAF6EF', soft: '#D3EDDD', tint: '#B0DEC1', mid: '#5DBB86', main: '#139A55', deep: '#0B5A36' },
  app: { bg: '#EFEAFB', soft: '#DED4F7', tint: '#C9B8F3', mid: '#A38AEC', main: '#7C3AED', deep: '#4C1D95' },
  integration: { bg: '#FCF0E0', soft: '#F7DEBE', tint: '#F3C993', mid: '#EEA54A', main: '#D97706', deep: '#7C2D12' },
};
const W = '#FFFFFF';
const S = (stroke: string, strokeWidth = 5) => ({ stroke, strokeWidth, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' });
const at = (x: number, y: number, s = 1, r = 0) => `translate(${x} ${y})${r ? ` rotate(${r})` : ''}${s !== 1 ? ` scale(${s})` : ''}`;

/* ---------- primitives (drawn around their own origin) ---------- */
const Person = ({ x, y, s = 1, fill }: { x: number; y: number; s?: number; fill: string }) =>
  <g transform={at(x, y, s)}><circle cy={-6} r={6} fill={fill} /><path d="M-11 13 Q-11 2 0 2 Q11 2 11 13 Z" fill={fill} /></g>;
const Check = ({ x, y, s = 1, c, w = 4 }: { x: number; y: number; s?: number; c: string; w?: number }) =>
  <path transform={at(x, y, s)} d="M-7 0 L-2 5 L7 -5" {...S(c, w / s)} />;
const Bolt = ({ x, y, s = 1, fill }: { x: number; y: number; s?: number; fill: string }) =>
  <path transform={at(x, y, s)} d="M2 -13 L-8 2 H-1 L-3 13 L8 -3 H1 Z" fill={fill} stroke={fill} strokeWidth={1.5} strokeLinejoin="round" />;
const Dots = ({ x, y, fill, gap = 11, r = 3.6 }: { x: number; y: number; fill: string; gap?: number; r?: number }) =>
  <g fill={fill}><circle cx={x - gap} cy={y} r={r} /><circle cx={x} cy={y} r={r} /><circle cx={x + gap} cy={y} r={r} /></g>;
const Bar = ({ x, y, w, fill, h = 5, o }: { x: number; y: number; w: number; fill: string; h?: number; o?: number }) =>
  <rect x={x} y={y} width={w} height={h} rx={h / 2} fill={fill} opacity={o} />;
function Bubble({ x, y, w, h, fill, tail = 'left', children }: { x: number; y: number; w: number; h: number; fill: string; tail?: 'left' | 'right'; children?: ReactNode }) {
  const b = y + h - 2;
  const d = tail === 'left' ? `M${x + 10} ${b} L${x + 5} ${b + 11} L${x + 24} ${b} Z` : `M${x + w - 10} ${b} L${x + w - 5} ${b + 11} L${x + w - 24} ${b} Z`;
  return <g><rect x={x} y={y} width={w} height={h} rx={Math.min(h / 2, 15)} fill={fill} /><path d={d} fill={fill} stroke={fill} strokeWidth={2} strokeLinejoin="round" />{children}</g>;
}
const Robot = ({ x, y, s = 1, p }: { x: number; y: number; s?: number; p: P }) => <g transform={at(x, y, s)}>
  <path d="M0 -28 V-41" {...S(p.main, 5)} /><circle cy={-45} r={6.5} fill={p.mid} />
  <rect x={-45} y={-11} width={12} height={24} rx={6} fill={p.mid} /><rect x={33} y={-11} width={12} height={24} rx={6} fill={p.mid} />
  <rect x={-36} y={-28} width={72} height={58} rx={19} fill={p.main} />
  <rect x={-26} y={-16} width={52} height={33} rx={14} fill={W} />
  <circle cx={-11} cy={-2} r={5} fill={p.deep} /><circle cx={11} cy={-2} r={5} fill={p.deep} />
  <path d="M-6 8 Q0 12 6 8" {...S(p.deep, 3)} />
</g>;
const Bag = ({ x, y, s = 1, body, handle, hole = W }: { x: number; y: number; s?: number; body: string; handle: string; hole?: string }) => <g transform={at(x, y, s)}>
  <path d="M-15 -24 V-31 a15 15 0 0 1 30 0 V-24" {...S(handle, 6)} />
  <rect x={-32} y={-26} width={64} height={58} rx={12} fill={body} />
  <circle cx={-15} cy={-15} r={3.2} fill={hole} /><circle cx={15} cy={-15} r={3.2} fill={hole} />
</g>;
const Badge = ({ x, y, r = 19, fill, children }: { x: number; y: number; r?: number; fill: string; children: ReactNode }) =>
  <g><circle cx={x} cy={y} r={r} fill={fill} stroke={W} strokeWidth={4} />{children}</g>;
function ticket(x: number, y: number, w: number, h: number, r = 9, n = 7) {
  const cy = y + h / 2;
  return `M${x + r} ${y} H${x + w - r} A${r} ${r} 0 0 1 ${x + w} ${y + r} V${cy - n} A${n} ${n} 0 0 0 ${x + w} ${cy + n} V${y + h - r} A${r} ${r} 0 0 1 ${x + w - r} ${y + h} H${x + r} A${r} ${r} 0 0 1 ${x} ${y + h - r} V${cy + n} A${n} ${n} 0 0 0 ${x} ${cy - n} V${y + r} A${r} ${r} 0 0 1 ${x + r} ${y} Z`;
}
/** App window frame shared by every application scene; content area is x 72–208, y 54–126. */
const Win = ({ p, children }: { p: P; children?: ReactNode }) => <g>
  <rect x={62} y={30} width={156} height={104} rx={14} fill={W} />
  <g fill={p.tint}><circle cx={76} cy={43} r={3.5} /><circle cx={87} cy={43} r={3.5} /><circle cx={98} cy={43} r={3.5} /></g>
  {children}
</g>;
/** Two-part plug on a diagonal cable. `reach` = length of the cable leaving the plug on the right. */
const Plug = ({ x, y, r = -32, p, reach = 150 }: { x: number; y: number; r?: number; p: P; reach?: number }) => <g transform={at(x, y, 1, r)}>
  <path d="M-46 0 H-170" {...S(p.deep, 8)} /><path d={`M46 0 H${reach}`} {...S(p.main, 8)} />
  <rect x={-6} y={-12} width={14} height={7} rx={3.5} fill={p.mid} /><rect x={-6} y={5} width={14} height={7} rx={3.5} fill={p.mid} />
  <rect x={-46} y={-20} width={36} height={40} rx={11} fill={p.deep} /><rect x={-14} y={-16} width={9} height={32} rx={3} fill={p.deep} />
  <rect x={4} y={-15} width={10} height={30} rx={3} fill={p.main} /><rect x={10} y={-22} width={38} height={44} rx={12} fill={p.main} />
  <path d="M24 -8 V8 M34 -8 V8" {...S(p.mid, 3.5)} />
</g>;

/* ---------- category base scenes (also the fallback for unknown ids) ---------- */
const base: Record<Category, (p: P) => ReactNode> = {
  assistant: p => <>
    <Robot x={120} y={94} p={p} />
    <Bubble x={164} y={30} w={64} h={36} fill={W}><Dots x={196} y={48} fill={p.main} /></Bubble>
  </>,
  automation: p => <>
    <path d="M80 80 H108" {...S(p.mid, 5)} />
    <path d="M164 80 C186 80 182 50 204 50 M164 80 C186 80 182 110 204 110" {...S(p.mid, 4)} strokeDasharray="5 8" />
    <rect x={36} y={58} width={44} height={44} rx={12} fill={p.mid} /><Bolt x={58} y={80} s={1.05} fill={W} />
    <rect x={108} y={52} width={56} height={56} rx={16} fill={p.main} /><Check x={136} y={80} s={1.6} c={W} w={5} />
    {[30, 90].map(y => <g key={y}><rect x={204} y={y} width={36} height={40} rx={8} fill={W} /><Bar x={212} y={y + 11} w={20} fill={p.tint} /><Bar x={212} y={y + 21} w={14} fill={p.soft} /></g>)}
  </>,
  app: p => <Win p={p}>
    <rect x={72} y={56} width={36} height={68} rx={8} fill={p.soft} />
    <Bar x={79} y={66} w={22} fill={p.mid} /><Bar x={79} y={78} w={18} fill={p.tint} /><Bar x={79} y={90} w={20} fill={p.tint} />
    <rect x={116} y={56} width={46} height={32} rx={8} fill={p.main} /><rect x={168} y={56} width={40} height={32} rx={8} fill={p.tint} />
    <rect x={116} y={94} width={92} height={30} rx={8} fill={p.soft} /><Bar x={126} y={106} w={44} fill={p.mid} />
  </Win>,
  integration: p => <Plug x={140} y={82} p={p} />,
};

/* ---------- template-specific scenes ---------- */
const scenes: Record<string, (p: P) => ReactNode> = {
  // Assistants
  'shopify-shopping': p => <>
    <Bag x={122} y={94} s={1.15} body={p.main} handle={p.deep} />
    <Bubble x={164} y={30} w={64} h={36} fill={W}><Dots x={196} y={48} fill={p.main} /></Bubble>
  </>,
  'customer-support': p => <>
    <path d="M92 98 A36 36 0 0 1 164 98" {...S(p.main, 9)} />
    <rect x={82} y={88} width={22} height={38} rx={10} fill={p.deep} /><rect x={152} y={88} width={22} height={38} rx={10} fill={p.deep} />
    <path d="M163 124 Q162 140 140 140" {...S(p.mid, 5)} /><circle cx={135} cy={140} r={6} fill={p.main} />
    <Bubble x={170} y={30} w={62} h={38} fill={W}><Bar x={182} y={42} w={38} fill={p.mid} /><Bar x={182} y={53} w={24} fill={p.tint} /></Bubble>
  </>,
  'lead-qualification': p => <>
    <circle cx={98} cy={28} r={6} fill={p.mid} /><circle cx={120} cy={22} r={6} fill={p.main} /><circle cx={142} cy={28} r={6} fill={p.tint} />
    <path d="M78 44 H162 L130 86 V116 L110 128 V86 Z" fill={p.main} stroke={p.main} strokeWidth={8} strokeLinejoin="round" />
    <path d="M90 54 H150 L142 64 H98 Z" fill={p.mid} stroke={p.mid} strokeWidth={3} strokeLinejoin="round" />
    <rect x={160} y={82} width={76} height={52} rx={12} fill={W} />
    <circle cx={181} cy={108} r={12} fill={p.soft} /><Person x={181} y={110} s={0.6} fill={p.main} />
    <Bar x={200} y={99} w={26} fill={p.mid} /><Bar x={200} y={111} w={18} fill={p.tint} />
  </>,
  'appointment-booking': p => <>
    <rect x={84} y={42} width={92} height={88} rx={14} fill={W} />
    <path d="M84 70 V56 a14 14 0 0 1 14 -14 H162 a14 14 0 0 1 14 14 V70 Z" fill={p.main} />
    <rect x={102} y={32} width={9} height={20} rx={4.5} fill={p.deep} /><rect x={149} y={32} width={9} height={20} rx={4.5} fill={p.deep} />
    {[0, 1, 2].flatMap(i => [0, 1].map(j => <rect key={`${i}${j}`} x={96 + i * 24} y={82 + j * 22} width={18} height={14} rx={4} fill={i === 1 && j === 1 ? p.main : p.soft} />))}
    <Badge x={180} y={122} fill={p.deep}><Check x={180} y={122} c={W} w={4} /></Badge>
  </>,
  'employee-knowledge': p => <>
    <path d="M66 62 V130 Q98 120 126 134 Q154 120 186 130 V62 Q154 54 126 66 Q98 54 66 62 Z" fill={p.main} />
    <path d="M126 62 Q100 48 72 56 V122 Q100 114 126 126 Z" fill={W} /><path d="M126 62 Q152 48 180 56 V122 Q152 114 126 126 Z" fill={W} />
    <g {...S(p.tint, 4)}><path d="M84 72 Q98 68 114 74" /><path d="M84 86 Q98 82 114 88" /><path d="M84 100 Q96 96 106 100" /><path d="M138 74 Q154 68 168 72" /><path d="M138 88 Q154 82 168 86" /></g>
    <Bubble x={170} y={22} w={58} h={34} fill={p.deep}><Dots x={199} y={39} fill={W} gap={10} r={3.2} /></Bubble>
  </>,
  'product-advisory': p => <>
    {([[104, -6, false], [176, 6, true]] as const).map(([x, r, pick]) => <g key={x} transform={at(x, 78, 1, r)}>
      <rect x={-30} y={-42} width={60} height={82} rx={10} fill={W} />
      <Bar x={-20} y={-31} w={28} h={6} fill={pick ? p.main : p.tint} />
      {[0, 1, 2, 3].map(i => <g key={i}><rect x={-20} y={-17 + i * 14} width={8} height={8} rx={2} fill={pick && i === 1 ? p.main : p.soft} /><Bar x={-7} y={-15.5 + i * 14} w={i % 2 ? 18 : 26} fill={pick && i === 1 ? p.mid : p.soft} /></g>)}
    </g>)}
    <Badge x={140} y={120} r={18} fill={p.main}><path transform={at(140, 120)} d="M-8 -4 H8 M4 -8 L8 -4 L4 0 M8 4 H-8 M-4 0 L-8 4 L-4 8" {...S(W, 3)} /></Badge>
  </>,
  'enquiry-assistant': p => <>
    <path d="M146 110 Q164 124 180 112" {...S(p.mid, 4)} strokeDasharray="2 8" /><path d="M173 107 L181 111 L176 118" {...S(p.mid, 4)} />
    <Robot x={102} y={96} s={0.9} p={p} />
    <Bubble x={132} y={22} w={50} h={38} fill={W}><path transform={at(157, 38)} d="M-5 -5 a5.5 5.5 0 1 1 7.5 5 c-2 .8 -2.5 2 -2.5 4.2" {...S(p.main, 3.6)} /><circle cx={157} cy={49} r={2.4} fill={p.main} /></Bubble>
    <circle cx={208} cy={104} r={26} fill={W} /><Person x={208} y={106} s={1.25} fill={p.deep} />
  </>,

  // Workflow automation
  'document-processing': p => <>
    <rect x={50} y={38} width={58} height={80} rx={10} fill={W} /><path d="M92 38 H98 a10 10 0 0 1 10 10 V54 H98 a6 6 0 0 1 -6 -6 Z" fill={p.tint} />
    <Bar x={60} y={60} w={30} fill={p.soft} /><Bar x={60} y={72} w={38} fill={p.soft} /><Bar x={60} y={84} w={26} fill={p.soft} /><Bar x={60} y={98} w={22} fill={p.main} />
    <path d="M114 78 H128" {...S(p.mid, 5)} />
    <rect x={130} y={60} width={36} height={36} rx={11} fill={p.main} />
    <path transform={at(148, 78)} d="M0 -10 Q2 -2 10 0 Q2 2 0 10 Q-2 2 -10 0 Q-2 -2 0 -10 Z" fill={W} />
    <path d="M166 78 H176 M176 52 V104 M176 52 H184 M176 78 H184 M176 104 H184" {...S(p.mid, 4)} />
    {[0, 1, 2].map(i => <g key={i}><rect x={186} y={43 + i * 26} width={56} height={18} rx={6} fill={W} /><rect x={192} y={48 + i * 26} width={8} height={8} rx={2} fill={[p.main, p.mid, p.tint][i]} /><Bar x={205} y={49.5 + i * 26} w={[28, 22, 30][i]} fill={p.soft} /></g>)}
  </>,
  'enquiry-routing': p => <>
    <rect x={52} y={38} width={38} height={28} rx={5} fill={W} /><path d="M55 41 L71 53 L87 41" {...S(p.tint, 3)} />
    <rect x={38} y={56} width={66} height={50} rx={12} fill={p.main} /><path d="M46 80 H60 L66 88 H76 L82 80 H96" {...S(W, 4)} />
    <path d="M104 81 C132 81 132 45 160 45 M104 81 H160 M104 81 C132 81 132 117 160 117" {...S(p.tint, 4)} />
    {[p.deep, p.main, p.mid].map((c, i) => <g key={i}><rect x={160} y={35 + i * 36} width={80} height={20} rx={10} fill={c} /><circle cx={171} cy={45 + i * 36} r={4.5} fill={W} /><Bar x={182} y={42.5 + i * 36} w={[40, 30, 46][i]} fill={W} o={0.75} /></g>)}
  </>,
  'lead-routing': p => <>
    <path d="M92 80 H120" {...S(p.mid, 5)} /><path d="M120 80 C142 80 146 48 170 48 M120 80 C142 80 146 112 170 112" {...S(p.mid, 5)} />
    <path d="M164 42 L171 48 L164 54 M164 106 L171 112 L164 118" {...S(p.mid, 5)} />
    <circle cx={120} cy={80} r={6} fill={p.deep} />
    <circle cx={66} cy={80} r={27} fill={p.main} /><Person x={66} y={82} s={1.15} fill={W} />
    <circle cx={202} cy={48} r={23} fill={W} /><Person x={202} y={50} s={0.95} fill={p.deep} />
    <circle cx={202} cy={112} r={23} fill={W} /><Person x={202} y={114} s={0.95} fill={p.mid} />
  </>,
  'approvals': p => <>
    <path d="M56 110 C98 110 98 58 140 58 S182 110 224 110" {...S(p.tint, 6)} />
    <path d="M56 110 C98 110 98 58 140 58" {...S(p.main, 6)} />
    <circle cx={56} cy={110} r={20} fill={p.main} /><Check x={56} y={110} s={1.2} c={W} w={4.5} />
    <circle cx={140} cy={58} r={20} fill={p.main} /><Check x={140} y={58} s={1.2} c={W} w={4.5} />
    <circle cx={224} cy={110} r={20} fill={W} stroke={p.main} strokeWidth={4} strokeDasharray="5 5" /><Dots x={224} y={110} fill={p.mid} gap={8} r={2.6} />
  </>,
  'reporting': p => <>
    <rect x={80} y={32} width={100} height={96} rx={12} fill={W} />
    <Bar x={94} y={45} w={40} h={6} fill={p.tint} /><Bar x={94} y={57} w={24} fill={p.soft} />
    {[[96, 20, p.tint], [116, 32, p.mid], [136, 26, p.tint], [156, 42, p.main]].map(([x, h, c]) => <rect key={x as number} x={x as number} y={116 - (h as number)} width={12} height={h as number} rx={3} fill={c as string} />)}
    <path d="M102 86 L122 74 L142 80 L162 62" {...S(p.deep, 3.5)} /><circle cx={162} cy={62} r={4.5} fill={p.deep} />
    <Badge x={186} y={118} r={20} fill={p.main}><path transform={at(186, 118)} d="M0 -9 V0 L6 4" {...S(W, 3.5)} /></Badge>
  </>,
  'support-tickets': p => <>
    {([[126, 70, -10, p.tint], [130, 79, -4, p.mid], [134, 88, 2, p.main]] as const).map(([x, y, r, c]) => <path key={r} transform={at(x, y, 1, r)} d={ticket(-52, -26, 104, 52)} fill={c} />)}
    <g transform={at(134, 88, 1, 2)}><path d="M-24 -17 V17" {...S(W, 3)} strokeDasharray="2 6" /><Bar x={-12} y={-12} w={44} h={6} fill={W} /><Bar x={-12} y={1} w={28} h={6} fill={W} o={0.6} /></g>
    <Badge x={194} y={118} fill={p.deep}><Check x={194} y={118} c={W} w={4} /></Badge>
  </>,
  'customer-onboarding': p => <>
    <path d="M44 122 C92 122 84 76 132 76 S176 40 216 40" {...S(p.tint, 9)} />
    <path d="M44 122 C92 122 84 76 132 76" {...S(p.main, 9)} />
    <path d="M44 122 C92 122 84 76 132 76 S176 40 216 40" {...S(W, 2)} strokeDasharray="4 9" opacity={0.85} />
    <circle cx={50} cy={122} r={15} fill={p.main} stroke={W} strokeWidth={3} /><Check x={50} y={122} c={W} w={3.5} />
    <circle cx={132} cy={76} r={15} fill={p.main} stroke={W} strokeWidth={3} /><Check x={132} y={76} c={W} w={3.5} />
    <circle cx={178} cy={58} r={11} fill={W} stroke={p.main} strokeWidth={3.5} />
    <path d="M218 54 V20" {...S(p.deep, 4)} /><path d="M218 21 H240 L233 29 L240 37 H218 Z" fill={p.main} stroke={p.main} strokeWidth={2} strokeLinejoin="round" />
  </>,
  'shopify-order-ops': p => <>
    <path d="M84 70 L100 48 H172 L156 70 Z" fill={p.mid} stroke={p.mid} strokeWidth={3} strokeLinejoin="round" />
    <path d="M156 70 L172 48 V106 L156 128 Z" fill={p.deep} stroke={p.deep} strokeWidth={3} strokeLinejoin="round" />
    <rect x={84} y={70} width={72} height={58} rx={5} fill={p.main} />
    <path d="M112 70 L128 48 H144 L128 70 Z" fill={p.tint} /><rect x={112} y={70} width={16} height={18} fill={p.tint} />
    <rect x={94} y={106} width={28} height={12} rx={3} fill={W} opacity={0.9} />
    <rect x={170} y={94} width={44} height={44} rx={13} fill={W} /><Bolt x={192} y={116} fill={p.main} />
  </>,

  // Interactive applications
  'status-portal': p => <Win p={p}>
    <Bar x={76} y={58} w={40} h={10} fill={p.mid} /><Bar x={124} y={60} w={50} h={6} fill={p.soft} />
    <path d="M84 92 H196" {...S(p.soft, 6)} /><path d="M84 92 H150" {...S(p.main, 6)} />
    <circle cx={84} cy={92} r={9} fill={p.main} /><Check x={84} y={92} s={0.65} c={W} w={3} />
    <circle cx={117} cy={92} r={9} fill={p.main} /><Check x={117} y={92} s={0.65} c={W} w={3} />
    <circle cx={150} cy={92} r={10} fill={W} stroke={p.main} strokeWidth={4} /><circle cx={150} cy={92} r={3.5} fill={p.main} />
    <circle cx={196} cy={92} r={8} fill={W} stroke={p.tint} strokeWidth={3.5} />
    <Bar x={76} y={114} w={78} h={6} fill={p.tint} /><Bar x={162} y={114} w={38} h={6} fill={p.soft} />
  </Win>,
  'quote-builder': p => <Win p={p}>
    {[0, 1, 2].map(i => <g key={i}>
      {i < 2 ? <><rect x={74} y={62 + i * 20} width={13} height={13} rx={3.5} fill={p.main} /><Check x={80.5} y={68.5 + i * 20} s={0.55} c={W} w={2.6} /></>
        : <rect x={75.5} y={63.5 + i * 20} width={10} height={10} rx={3} fill={W} stroke={p.tint} strokeWidth={2.5} />}
      <Bar x={93} y={66 + i * 20} w={[34, 28, 32][i]} fill={p.tint} />
    </g>)}
    <rect x={140} y={54} width={68} height={72} rx={10} fill={p.soft} />
    <rect x={148} y={62} width={52} height={16} rx={5} fill={p.deep} /><Bar x={174} y={67.5} w={20} fill={W} />
    {[0, 1, 2].flatMap(r => [0, 1, 2].map(c => <rect key={`${r}${c}`} x={148 + c * 18} y={86 + r * 13} width={16} height={10} rx={3} fill={r === 2 && c === 2 ? p.main : W} />))}
  </Win>,
  'configurator': p => <Win p={p}>
    <rect x={72} y={56} width={80} height={68} rx={10} fill={p.soft} />
    <rect x={92} y={70} width={42} height={24} rx={7} fill={p.mid} />
    <rect x={88} y={90} width={50} height={18} rx={6} fill={p.main} />
    <rect x={80} y={82} width={13} height={26} rx={6} fill={p.deep} /><rect x={133} y={82} width={13} height={26} rx={6} fill={p.deep} />
    <path d="M90 108 V115 M136 108 V115" {...S(p.deep, 3.5)} />
    <circle cx={172} cy={68} r={12} fill={W} stroke={p.main} strokeWidth={3} /><circle cx={172} cy={68} r={7.5} fill={p.main} />
    <circle cx={198} cy={68} r={8} fill={p.deep} /><circle cx={172} cy={94} r={8} fill={p.mid} /><circle cx={198} cy={94} r={8} fill={p.tint} />
    <path d="M164 117 H206" {...S(p.soft, 5)} /><path d="M164 117 H186" {...S(p.mid, 5)} /><circle cx={186} cy={117} r={5.5} fill={p.main} />
  </Win>,
  'dealer-portal': p => <Win p={p}>
    {Array.from({ length: 8 }, (_, k) => <circle key={`c${k}`} cx={80.5 + 17 * k} cy={68} r={8.5} fill={k % 2 ? p.tint : p.main} />)}
    {Array.from({ length: 8 }, (_, k) => <rect key={`r${k}`} x={72 + 17 * k} y={54} width={17} height={14} fill={k % 2 ? p.tint : p.main} />)}
    <rect x={78} y={86} width={34} height={34} rx={6} fill={p.soft} /><circle cx={95} cy={103} r={8} fill={p.mid} />
    <rect x={118} y={86} width={34} height={34} rx={6} fill={p.soft} /><rect x={127} y={96} width={16} height={14} rx={3} fill={p.mid} />
    <rect x={164} y={84} width={36} height={40} rx={5} fill={p.deep} /><circle cx={192} cy={105} r={2.6} fill={W} />
  </Win>,
  'ops-interface': p => <Win p={p}>
    <rect x={72} y={56} width={26} height={68} rx={7} fill={p.deep} />
    <g fill={W} opacity={0.75}><circle cx={85} cy={68} r={3} /><circle cx={85} cy={81} r={3} /><circle cx={85} cy={94} r={3} /></g>
    {[106, 142, 178].map((x, i) => <g key={x}><rect x={x} y={56} width={30} height={22} rx={6} fill={p.soft} /><Bar x={x + 7} y={64} w={[16, 12, 14][i]} h={6} fill={[p.main, p.mid, p.main][i]} /></g>)}
    <circle cx={124} cy={104} r={14} fill="none" stroke={p.tint} strokeWidth={7} />
    <circle cx={124} cy={104} r={14} fill="none" stroke={p.main} strokeWidth={7} strokeDasharray="56 100" transform="rotate(-90 124 104)" />
    {[14, 24, 18, 30].map((h, i) => <rect key={i} x={154 + i * 13} y={124 - h} width={9} height={h} rx={2.5} fill={i % 2 ? p.main : p.mid} />)}
  </Win>,
  'account-portal': p => <Win p={p}>
    <circle cx={96} cy={78} r={19} fill={p.main} /><Person x={96} y={81} s={0.95} fill={W} />
    <Bar x={124} y={67} w={60} h={7} fill={p.mid} /><Bar x={124} y={81} w={42} h={6} fill={p.tint} />
    {[0, 1].map(i => <g key={i}><rect x={76} y={103 + i * 13} width={9} height={10} rx={2.5} fill={p.tint} /><Bar x={92} y={105.5 + i * 13} w={[60, 48][i]} fill={p.soft} /><Bar x={176} y={103 + i * 13} w={28} h={10} fill={[p.main, p.mid][i]} /></g>)}
  </Win>,

  // MCP integrations — plug on the left, the thing being opened up on the right
  'saas-to-chatgpt': p => <>
    <Plug x={110} y={98} p={p} reach={72} />
    <g fill={W}><circle cx={192} cy={58} r={15} /><circle cx={210} cy={46} r={19} /><circle cx={228} cy={60} r={12} /><rect x={186} y={56} width={46} height={17} rx={8.5} /></g>
    <rect x={200} y={44} width={9} height={9} rx={2.5} fill={p.main} /><rect x={212} y={44} width={9} height={9} rx={2.5} fill={p.mid} />
    <rect x={200} y={56} width={9} height={9} rx={2.5} fill={p.tint} /><rect x={212} y={56} width={9} height={9} rx={2.5} fill={p.main} />
  </>,
  'crm-integration': p => <>
    <Plug x={110} y={98} p={p} reach={72} />
    <rect x={176} y={26} width={64} height={48} rx={11} fill={W} />
    <circle cx={194} cy={45} r={10} fill={p.soft} /><Person x={194} y={47} s={0.55} fill={p.main} />
    <Bar x={210} y={38} w={22} fill={p.mid} /><Bar x={210} y={49} w={16} fill={p.tint} /><Bar x={186} y={62} w={46} fill={p.soft} />
  </>,
  'erp-integration': p => <>
    <Plug x={110} y={98} p={p} reach={72} />
    <path d="M178 76 V46 L192 54 V46 L206 54 V46 L220 54 V30 H234 V76 Z" fill={W} stroke={W} strokeWidth={4} strokeLinejoin="round" />
    <g fill={p.tint}><rect x={184} y={62} width={8} height={8} rx={2} /><rect x={198} y={62} width={8} height={8} rx={2} /><rect x={212} y={62} width={8} height={8} rx={2} /></g>
    <rect x={224} y={38} width={6} height={10} rx={2} fill={p.mid} />
  </>,
  'database-integration': p => <>
    <Plug x={110} y={98} p={p} reach={72} />
    <rect x={182} y={30} width={48} height={44} fill={W} /><ellipse cx={206} cy={74} rx={24} ry={8} fill={W} />
    <ellipse cx={206} cy={30} rx={24} ry={8} fill={p.tint} stroke={W} strokeWidth={3} />
    <path d="M182 45 A24 8 0 0 0 230 45 M182 59 A24 8 0 0 0 230 59" {...S(p.tint, 3)} />
  </>,
  'custom-api-mcp': p => <>
    <Plug x={110} y={98} p={p} reach={72} />
    <rect x={180} y={24} width={54} height={54} rx={14} fill={W} />
    <path d="M199 37 Q193 37 193 43 V47 Q193 51 189 51 Q193 51 193 55 V59 Q193 65 199 65 M215 37 Q221 37 221 43 V47 Q221 51 225 51 Q221 51 221 55 V59 Q221 65 215 65" {...S(p.main, 4)} />
    <circle cx={207} cy={51} r={3.2} fill={p.mid} />
  </>,
  'shopify-mcp': p => <>
    <Plug x={110} y={98} p={p} reach={72} />
    <Bag x={207} y={54} s={0.82} body={W} handle={p.main} hole={p.tint} />
  </>,
  'knowledge-mcp': p => <>
    <Plug x={110} y={98} p={p} reach={72} />
    <rect x={180} y={60} width={56} height={15} rx={4} fill={W} /><Bar x={188} y={65.5} w={30} h={4} fill={p.tint} />
    <rect x={185} y={45} width={48} height={15} rx={4} fill={p.tint} /><Bar x={193} y={50.5} w={24} h={4} fill={W} />
    <rect x={182} y={30} width={50} height={15} rx={4} fill={W} /><Bar x={190} y={35.5} w={28} h={4} fill={p.mid} />
  </>,
};

/* ---------- platform logos (small corner chip; never implies a live connection) ---------- */
const logoFor: Record<string, string[]> = {
  shopify: ['shopify'], hubspot: ['hubspot'], gdrive: ['googledrive'], sheets: ['googlesheets'], calendar: ['googlecalendar', 'calendly'],
  helpdesk: ['zendesk'], db: ['postgresql', 'mysql'], whatsapp: ['whatsapp'], slack: ['slack'], gmail: ['gmail'], calendly: ['calendly'],
  odoo: ['odoo'], postgres: ['postgresql'], mysql: ['mysql'], zendesk: ['zendesk'], google: ['google'], claude: ['claude'],
};
const logoName: Record<string, string> = {
  shopify: 'Shopify', hubspot: 'HubSpot', googledrive: 'Google Drive', googlesheets: 'Google Sheets', googlecalendar: 'Google Calendar', calendly: 'Calendly',
  zendesk: 'Zendesk', postgresql: 'PostgreSQL', mysql: 'MySQL', whatsapp: 'WhatsApp', slack: 'Slack', gmail: 'Gmail', odoo: 'Odoo', google: 'Google', claude: 'Claude',
};
export const logosOf = (t: Template) => [...new Set([...(t.shopify ? ['shopify'] : []), ...t.integrations.flatMap(i => logoFor[i.id] ?? [])])].slice(0, 3);

type Size = 'sm' | 'md' | 'lg';
function Scene({ category, id, size }: { category: Category; id?: string; size: Size }) {
  const p = artPalette[category];
  const draw = (id && scenes[id]) || base[category];
  return <svg viewBox={size === 'sm' ? '40 8 200 144' : '0 0 280 160'} preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">
    <circle cx={140} cy={80} r={60} fill={p.soft} />
    {size !== 'sm' && <><circle cx={34} cy={26} r={4} fill={p.tint} opacity={0.7} /><circle cx={252} cy={136} r={6} fill={p.tint} opacity={0.55} /></>}
    {draw(p)}
  </svg>;
}

/** Template illustration. `client`/`context` are accepted for call-site compatibility; the art itself is client-neutral. */
export function TemplateArt({ t, size = 'md' }: { t: Template; client?: string; context?: string; size?: Size }) {
  const logos = size === 'sm' ? [] : logosOf(t);
  return <div className={`art art-${t.category} art-${size}`} role="img" aria-label={t.name} style={{ background: artPalette[t.category].bg }}>
    <Scene category={t.category} id={t.id} size={size} />
    {logos.length > 0 && <span className="art-logos" aria-hidden="true">{logos.map(l => <span key={l} className="art-logo" title={`Works with ${logoName[l] ?? l}`}><img src={`/brand/integrations/${l}.svg`} alt="" /></span>)}</span>}
  </div>;
}

/** Category emblem: the base scene of a category, used in section headings. */
export function CategoryArt({ category, label }: { category: Category; label?: string }) {
  return <div className={`art art-${category} art-sm`} style={{ background: artPalette[category].bg }} {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}>
    <Scene category={category} size="sm" />
  </div>;
}
