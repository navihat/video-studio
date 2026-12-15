import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';

import { FONT } from './fonts.js';

const INK = '#1f2937';
const ORANGE = '#f97316';
const RED = '#ef4444';
const GREEN = '#16a34a';
const YELLOW = '#facc15';

// Pops in at `at` seconds after the scene starts.
const usePop = (at = 0, damping = 12) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - Math.round(at * fps), fps, config: { damping, stiffness: 160 } });
};

const Pop = ({ at, rotate = 0, style, children }) => {
  const p = usePop(at);
  return (
    <div style={{ position: 'absolute', transform: `scale(${p}) rotate(${rotate}deg)`, opacity: Math.min(1, p * 2), ...style }}>
      {children}
    </div>
  );
};

const text = (size, color, extra) => ({ fontFamily: FONT, fontWeight: 800, fontSize: size, color, lineHeight: 1.2, textAlign: 'center', ...extra });

export const LabelChip = ({ label }) => {
  const p = usePop(0.2, 10);
  return (
    <AbsoluteFill style={{ alignItems: 'center', paddingTop: 290 }}>
      <div
        style={{
          ...text(60, 'white', { letterSpacing: 2, whiteSpace: 'nowrap' }),
          fontWeight: 900,
          background: ORANGE,
          padding: '16px 36px',
          borderRadius: 22,
          border: '5px solid white',
          boxShadow: '0 8px 24px rgba(0,0,0,.35)',
          height: 'fit-content',
          transform: `scale(${p}) rotate(${-8 * (1 - p)}deg)`,
        }}
      >
        {label}
      </div>
    </AbsoluteFill>
  );
};

const Line = ({ t, size = 50, color = INK, style }) => <div style={text(size, color, style)}>{t}</div>;

const renderers = {
  text: (e) => (
    <Pop at={e.at} rotate={e.rotate} style={{ left: e.x - (e.w ?? 700) / 2, top: e.y, width: e.w ?? 700 }}>
      <Line t={e.t} size={e.size} color={e.color} style={e.bg && { background: e.bg, padding: '14px 26px', borderRadius: 24, border: `6px solid ${INK}` }} />
    </Pop>
  ),
  stamp: (e) => (
    <Pop at={e.at} rotate={-14} style={{ left: 540 - 330, top: e.y, width: 660 }}>
      <div style={{ ...text(110, RED), background: 'rgba(255,255,255,.92)', border: `14px solid ${RED}`, borderRadius: 18, padding: '10px 20px' }}>{e.t}</div>
    </Pop>
  ),
  card: (e) => (
    <Pop at={e.at} style={{ left: 120, top: e.y, width: 840 }}>
      <div style={{ background: e.light ? 'white' : '#111827', border: `8px solid ${e.light ? INK : ORANGE}`, borderRadius: 34, padding: '40px 44px', display: 'flex', flexDirection: 'column', gap: 18 }}>
        {e.lines.map((l, i) => (
          <div key={i}>
            <Line {...l} />
            {l.rule && <div style={{ height: 4, background: '#374151', marginTop: 18 }} />}
          </div>
        ))}
      </div>
    </Pop>
  ),
  ticklist: (e) => (
    <Pop at={e.at} style={{ left: 120, top: e.y, width: 840 }}>
      <div style={{ background: 'white', border: `8px solid ${INK}`, borderRadius: 34, padding: '34px 40px' }}>
        <Line t={e.title} size={54} style={{ marginBottom: 6 }} />
        <Line t={e.title2} size={54} color={RED} style={{ marginBottom: 24 }} />
        {e.items.map((t, i) => (
          <ItemRow key={i} t={t} at={(e.at ?? 0) + 0.6 + i * (e.gap ?? 0.8)} />
        ))}
      </div>
    </Pop>
  ),
  grid: (e) => {
    const cols = 5;
    const cell = 130;
    return (
      <Pop at={e.at} style={{ left: 540 - (cols * cell) / 2, top: e.y, width: cols * cell }}>
        <svg width={cols * cell} height={4 * cell} viewBox={`0 0 ${cols * cell} ${4 * cell}`}>
          {Array.from({ length: 20 }, (_, i) => {
            const cx = (i % cols) * cell + cell / 2;
            const cy = Math.floor(i / cols) * cell + cell / 2;
            const bad = i === 7;
            return (
              <g key={i}>
                {bad ? (
                  <>
                    <circle cx={cx} cy={cy} r={62} fill="none" stroke={ORANGE} strokeWidth={10} />
                    <path d={`M${cx - 26} ${cy - 26}L${cx + 26} ${cy + 26}M${cx + 26} ${cy - 26}L${cx - 26} ${cy + 26}`} stroke={RED} strokeWidth={18} strokeLinecap="round" />
                  </>
                ) : (
                  <path d={`M${cx - 28} ${cy}L${cx - 8} ${cy + 22}L${cx + 30} ${cy - 24}`} fill="none" stroke={GREEN} strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" />
                )}
              </g>
            );
          })}
        </svg>
      </Pop>
    );
  },
  table: (e) => (
    <Pop at={e.at} style={{ left: e.x - (e.w ?? 800) / 2, top: e.y }}>
      <div style={{ width: e.w ?? 800, height: 40, background: '#b45309', border: `7px solid ${INK}`, borderRadius: 12 }} />
      <div style={{ width: e.w ?? 800, height: 230, background: '#92400e', border: `7px solid ${INK}`, borderTop: 'none' }} />
    </Pop>
  ),
  board: (e) => (
    <Pop at={e.at} style={{ left: e.x - e.w / 2, top: e.y, width: e.w }}>
      <div style={{ height: e.h, background: 'white', border: `10px solid ${INK}`, borderRadius: 16, padding: 24 }}>
        <Line t={e.t} size={e.size ?? 54} />
        {e.ticks > 0 && (
          <svg width={e.w - 68} height={110} viewBox={`0 0 ${e.w - 68} 110`}>
            {Array.from({ length: e.ticks }, (_, i) => (
              <path key={i} d={`M${60 + i * 130} 60l24 26l46-60`} fill="none" stroke={GREEN} strokeWidth={16} strokeLinecap="round" strokeLinejoin="round" />
            ))}
          </svg>
        )}
      </div>
    </Pop>
  ),
  arrow: (e) => {
    const dx = e.x2 - e.x1;
    const dy = e.y2 - e.y1;
    const a = Math.atan2(dy, dx);
    const hx = (s) => e.x2 - Math.cos(a + s) * 44;
    const hy = (s) => e.y2 - Math.sin(a + s) * 44;
    return (
      <Pop at={e.at} style={{ left: 0, top: 0 }}>
        <svg width={1080} height={1920} style={{ position: 'absolute', left: 0, top: 0 }}>
          <path d={`M${e.x1} ${e.y1}L${e.x2} ${e.y2}M${hx(0.5)} ${hy(0.5)}L${e.x2} ${e.y2}L${hx(-0.5)} ${hy(-0.5)}`} fill="none" stroke={e.color ?? ORANGE} strokeWidth={26} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </Pop>
    );
  },
  tree: (e) => (
    <Pop at={e.at} style={{ left: e.x - 130, top: e.y - e.h, width: 260 }}>
      <svg width={260} height={e.h} viewBox={`0 0 260 ${e.h}`} style={{ display: 'block' }}>
        <rect x={105} y={e.h * 0.45} width={50} height={e.h * 0.55} fill="#92400e" stroke={INK} strokeWidth={7} />
        <ellipse cx={130} cy={e.h * 0.33} rx={120} ry={e.h * 0.33} fill="#22c55e" stroke={INK} strokeWidth={7} />
        <ellipse cx={95} cy={e.h * 0.3} rx={34} ry={22} fill="#4ade80" />
      </svg>
    </Pop>
  ),
  house: (e) => (
    <Pop at={e.at} style={{ left: e.x - e.w / 2, top: e.y - e.w * 0.85, width: e.w }}>
      <svg width={e.w} height={e.w * 0.85} viewBox="0 0 100 85" style={{ display: 'block' }}>
        <rect x={8} y={32} width={84} height={53} fill="#fff7ed" stroke={INK} strokeWidth={2.4} />
        <path d="M2 34L50 2L98 34Z" fill="#ef4444" stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
        <rect x={40} y={50} width={20} height={35} fill="#92400e" stroke={INK} strokeWidth={2.4} />
        <rect x={14} y={46} width={18} height={16} fill="#93c5fd" stroke={INK} strokeWidth={2.4} />
        <rect x={68} y={46} width={18} height={16} fill="#93c5fd" stroke={INK} strokeWidth={2.4} />
      </svg>
    </Pop>
  ),
  bed: (e) => (
    <Pop at={e.at} style={{ left: e.x - e.w / 2, top: e.y - 150, width: e.w }}>
      <div style={{ height: 150, background: '#f472b6', border: `7px solid ${INK}`, borderRadius: '20px 20px 6px 6px' }} />
    </Pop>
  ),
  cta: (e) => (
    <>
      <Pop at={e.at} style={{ left: 140, top: 520, width: 800 }}>
        <Line t={e.title} size={66} color="#e0e7ff" />
      </Pop>
      <Pop at={e.at + 0.4} style={{ left: 150, top: 1150, width: 390 }}>
        <div style={{ ...text(54, INK, { fontWeight: 900 }), background: YELLOW, borderRadius: 24, height: 96, lineHeight: '96px' }}>LINK MUA</div>
      </Pop>
      <Pop at={e.at + 0.6} style={{ left: 100, top: 1580 }}>
        <svg width={260} height={320} viewBox="0 0 260 320">
          <path d="M150 10 C150 120 110 200 80 280" fill="none" stroke={YELLOW} strokeWidth={24} strokeLinecap="round" />
          <path d="M20 220 L80 310 L150 230" fill="none" stroke={YELLOW} strokeWidth={24} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </Pop>
    </>
  ),
};

const ItemRow = ({ t, at }) => {
  const p = usePop(at);
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 24, margin: '14px 0', opacity: Math.min(1, p * 2) }}>
      <div style={{ width: 54, height: 54, border: `6px solid ${INK}`, borderRadius: 10, flex: 'none', position: 'relative' }}>
        <svg width={54} height={54} viewBox="0 0 54 54" style={{ position: 'absolute', left: -6, top: -6, transform: `scale(${p})` }}>
          <path d="M12 28L24 40L46 12" fill="none" stroke={RED} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <div style={{ ...text(46, INK), textAlign: 'left' }}>{t}</div>
    </div>
  );
};

// Hand-placed items from scene.props.overlay, all inside the safe zone (x 110-970, never y 1300-1560).
export const Overlay = ({ items = [], label }) => (
  <AbsoluteFill>
    {label && <LabelChip label={label} />}
    {items.map((e, i) => <div key={i}>{renderers[e.type](e)}</div>)}
  </AbsoluteFill>
);
