import { spring, useCurrentFrame, useVideoConfig } from 'remotion';

const INK = '#1f2937';
const SKIN = '#fff7ed';
const RAD = Math.PI / 180;

// Arm angles in degrees per arm [upper, forearm]: 0 hangs down, 90 sticks out sideways, 180 points up, negative crosses the chest.
// "l" is the arm on the left of the screen, "r" on the right (before flipping). Every character shares this skeleton.
const POSES = {
  stand: { l: [14, 8], r: [14, 8], tilt: 0 },
  nod: { l: [14, 8], r: [14, 8], tilt: 0 },
  laugh: { l: [30, 20], r: [30, 20], tilt: 0 },
  wave: { l: [14, 8], r: [135, 165], tilt: 0 },
  point: { l: [14, 8], r: [92, 92], tilt: 0 },
  talk: { l: [14, 8], r: [55, 105], tilt: 0 },
  sad: { l: [8, 2], r: [8, 2], tilt: 9 },
  arms_up: { l: [150, 175], r: [150, 175], tilt: 0 },
  shrug: { l: [55, 120], r: [55, 120], tilt: 0 },
  hug: { l: [35, -85], r: [35, -85], tilt: 0 },
  think: { l: [14, 8], r: [38, 192], tilt: -6 },
};
const BUILD = { slim: { shoulder: 0.07, hip: 0.07 }, round: { shoulder: 0.1, hip: 0.12 }, broad: { shoulder: 0.15, hip: 0.16 } };

const mix = (a, b, p) => a + (b - a) * p;

// Which key is active at this time, and how far the move from the previous one has got.
const usePose = (keys) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  let i = 0;
  keys.forEach((k, n) => {
    if (k.at <= t) i = n;
  });
  const cur = keys[i];
  const prev = keys[Math.max(0, i - 1)];
  const p = i === 0 ? 1 : spring({ frame: frame - Math.round(cur.at * fps), fps, config: { damping: 14, stiffness: 130 } });
  const a = POSES[prev.pose];
  const b = POSES[cur.pose];
  const pose = {
    l: a.l.map((v, n) => mix(v, b.l[n], p)),
    r: a.r.map((v, n) => mix(v, b.r[n], p)),
    tilt: mix(a.tilt, b.tilt, p),
  };
  return { pose, name: cur.pose, face: cur.face, frame, t };
};

const Limb = ({ pts, color, w }) => {
  const d = `M${pts.map((q) => q.join(' ')).join('L')}`;
  return (
    <>
      <path d={d} fill="none" stroke={INK} strokeWidth={w + 7} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
    </>
  );
};

const Hair = ({ kind, color, r, back }) => {
  const st = { fill: color, stroke: INK, strokeWidth: 5, strokeLinejoin: 'round' };
  const fringe = `M${-r * 0.99} ${-r * 0.15}A${r} ${r} 0 0 1 ${r * 0.99} ${-r * 0.15}Q0 ${-r * 0.62} ${-r * 0.99} ${-r * 0.15}Z`;
  if (back) {
    return kind === 'long' ? <rect x={-r * 1.18} y={-r * 0.9} width={r * 2.36} height={r * 2.5} rx={r * 0.6} {...st} /> : null;
  }
  switch (kind) {
    case 'short':
    case 'long':
      return <path d={fringe} {...st} />;
    case 'bun':
      return (
        <>
          <circle cx={0} cy={-r * 1.12} r={r * 0.38} {...st} />
          <path d={fringe} {...st} />
        </>
      );
    case 'pigtails':
      return (
        <>
          <circle cx={-r * 1.2} cy={r * 0.15} r={r * 0.32} {...st} />
          <circle cx={r * 1.2} cy={r * 0.15} r={r * 0.32} {...st} />
          <path d={fringe} {...st} />
        </>
      );
    case 'spiky':
      return <path d={`M${-r} ${-r * 0.2}L${-r * 0.75} ${-r * 1.35}L${-r * 0.35} ${-r * 0.8}L0 ${-r * 1.5}L${r * 0.35} ${-r * 0.8}L${r * 0.75} ${-r * 1.35}L${r} ${-r * 0.2}Q0 ${-r * 0.5} ${-r} ${-r * 0.2}Z`} {...st} />;
    default:
      return null;
  }
};

const Hat = ({ kind, color, r, back }) => {
  const st = { fill: color, stroke: INK, strokeWidth: 5, strokeLinejoin: 'round' };
  if (back) return kind === 'hood' ? <circle cx={0} cy={0} r={r * 1.3} {...st} /> : null;
  switch (kind) {
    case 'cap':
      return (
        <>
          <path d={`M${-r} ${-r * 0.2}A${r} ${r} 0 0 1 ${r} ${-r * 0.2}Z`} {...st} />
          <rect x={0} y={-r * 0.34} width={r * 1.6} height={r * 0.2} rx={r * 0.1} {...st} />
        </>
      );
    case 'detective':
      return (
        <>
          <path d={`M${-r * 0.8} ${-r * 0.45}Q${-r * 0.8} ${-r * 1.35} 0 ${-r * 1.35}Q${r * 0.8} ${-r * 1.35} ${r * 0.8} ${-r * 0.45}Z`} {...st} />
          <ellipse cx={0} cy={-r * 0.45} rx={r * 1.55} ry={r * 0.22} {...st} />
        </>
      );
    case 'beanie':
      return (
        <>
          <path d={`M${-r} ${-r * 0.15}A${r} ${r * 1.1} 0 0 1 ${r} ${-r * 0.15}Z`} {...st} />
          <rect x={-r * 1.02} y={-r * 0.38} width={r * 2.04} height={r * 0.3} rx={r * 0.12} fill="#f97316" stroke={INK} strokeWidth={5} />
          <circle cx={0} cy={-r * 1.18} r={r * 0.22} {...st} />
        </>
      );
    default:
      return null;
  }
};

const Mouth = ({ face, r, frame }) => {
  const st = { fill: 'none', stroke: INK, strokeWidth: Math.max(4, r * 0.1), strokeLinecap: 'round' };
  const y = r * 0.38;
  if (face === 'talk') {
    const open = 0.1 + 0.16 * Math.abs(Math.sin(frame * 0.55));
    return <ellipse cx={0} cy={y} rx={r * 0.2} ry={r * open} fill={INK} />;
  }
  if (face === 'o') return <circle cx={0} cy={y} r={r * 0.14} fill={INK} />;
  if (face === 'flat') return <path d={`M${-r * 0.3} ${y}L${r * 0.3} ${y}`} {...st} />;
  if (face === 'sad') return <path d={`M${-r * 0.32} ${y + r * 0.12}Q0 ${y - r * 0.2} ${r * 0.32} ${y + r * 0.12}`} {...st} />;
  return <path d={`M${-r * 0.35} ${y - r * 0.05}Q0 ${y + r * 0.35} ${r * 0.35} ${y - r * 0.05}`} {...st} />;
};

// One stick figure. `size` is its standing height in px; its feet sit at the bottom of the SVG.
export const Figure = ({ character: c, keys, size, flip, seated, speaking, walking }) => {
  const { pose: keyed, name, face, frame } = usePose(keys);
  const swing = Math.sin(frame * 0.3);
  // While walking, arms and legs swing against each other whatever pose the key names.
  const pose = walking ? { ...keyed, l: [14 + swing * 40, 8], r: [14 - swing * 40, 8] } : keyed;
  const h = size * c.height;
  const r = 0.13 * h;
  const { shoulder, hip } = BUILD[c.build];
  const sw = shoulder * h;
  const hw = hip * h;
  const w = Math.max(10, 0.035 * h);

  const bounce = walking ? Math.abs(swing) * 0.015 * h : name === 'laugh' ? Math.abs(Math.sin(frame * 0.5)) * 0.03 * h : Math.sin(frame / 14) * 0.004 * h;
  const nod = name === 'nod' ? Math.sin(frame * 0.4) * 0.025 * h : 0;
  const hipY = (seated ? -0.2 : -0.4) * h - bounce;
  const neckY = hipY - 0.32 * h;
  const headY = neckY - 0.02 * h - r + nod;

  const arm = (side, [a, b]) => {
    const s0 = [side * sw, neckY + 0.03 * h];
    const len = 0.16 * h;
    const e = [s0[0] + side * Math.sin(a * RAD) * len, s0[1] + Math.cos(a * RAD) * len];
    const hand = [e[0] + side * Math.sin(b * RAD) * len, e[1] + Math.cos(b * RAD) * len];
    return { pts: [s0, e, hand], hand };
  };
  const left = arm(-1, pose.l);
  const right = arm(1, pose.r);

  const legs = walking
    ? [-1, 1].map((side) => {
        const angle = side * swing * 28 * RAD;
        return [[side * hw * 0.5, hipY], [side * hw * 0.5 + Math.sin(angle) * 0.4 * h, hipY + Math.cos(angle) * 0.4 * h]];
      })
    : seated
    ? [[[-hw * 0.5, hipY], [0.24 * h, hipY], [0.24 * h, 0]], [[hw * 0.5, hipY], [0.34 * h, hipY], [0.34 * h, 0]]]
    : [[[-hw * 0.5, hipY], [-hw * 0.5 - 0.07 * h, 0]], [[hw * 0.5, hipY], [hw * 0.5 + 0.07 * h, 0]]];

  const W = h * 1.9;
  const H = h * 1.2;
  const pad = 0.05 * h;
  const handR = right.hand;

  return (
    <svg width={W} height={H} viewBox={`${-W / 2} ${-H + pad} ${W} ${H}`} style={{ overflow: 'visible', display: 'block' }}>
      <g transform={flip ? 'scale(-1 1)' : undefined}>
        {seated && (
          <g stroke={INK} strokeWidth={7} strokeLinecap="round" fill="none">
            <path d={`M${-0.2 * h} ${hipY - 0.3 * h}L${-0.2 * h} ${hipY + 0.02 * h}L${0.4 * h} ${hipY + 0.02 * h}M${-0.2 * h} ${hipY + 0.02 * h}L${-0.2 * h} 0M${0.38 * h} ${hipY + 0.02 * h}L${0.38 * h} 0`} stroke="#dc2626" />
          </g>
        )}
        {legs.map((pts, i) => (
          <Limb key={i} pts={pts} color={c.pants} w={w} />
        ))}
        {!seated && !walking && [-1, 1].map((s) => <path key={s} d={`M${s * (hw * 0.5 + 0.07 * h)} 0l${0.07 * h} 0`} stroke={INK} strokeWidth={w * 0.9} strokeLinecap="round" />)}
        <Limb pts={left.pts} color={c.shirt} w={w * 0.9} />
        <path d={`M${-sw} ${neckY}L${sw} ${neckY}L${hw} ${hipY}L${-hw} ${hipY}Z`} fill={c.shirt} stroke={INK} strokeWidth={7} strokeLinejoin="round" />
        {c.tie && <path d={`M${-0.025 * h} ${neckY}L${0.025 * h} ${neckY}L${0.03 * h} ${neckY + 0.16 * h}L0 ${neckY + 0.2 * h}L${-0.03 * h} ${neckY + 0.16 * h}Z`} fill={c.tie} stroke={INK} strokeWidth={3} />}
        {c.prop === 'folder' && <rect x={-0.04 * h} y={neckY + 0.1 * h} width={0.13 * h} height={0.17 * h} rx={6} fill="#f97316" stroke={INK} strokeWidth={5} />}
        <Limb pts={right.pts} color={c.shirt} w={w * 0.9} />
        {[left, right].map((a, i) => (
          <circle key={i} cx={a.hand[0]} cy={a.hand[1]} r={w * 0.62} fill={SKIN} stroke={INK} strokeWidth={4} />
        ))}
        {c.prop === 'magnifier' && (
          <g stroke={INK} strokeWidth={7} strokeLinecap="round" fill="rgba(147,197,253,.5)">
            <path d={`M${handR[0]} ${handR[1]}l${0.05 * h} ${0.05 * h}`} />
            <circle cx={handR[0] - 0.01 * h} cy={handR[1] - 0.06 * h} r={0.07 * h} />
          </g>
        )}
        {c.prop === 'paper' && <rect x={handR[0] - 0.05 * h} y={handR[1] - 0.14 * h} width={0.12 * h} height={0.16 * h} fill="white" stroke={INK} strokeWidth={5} />}
        <g transform={`translate(0 ${headY}) rotate(${pose.tilt + nod * 40})`}>
          <Hat kind={c.hat} color={c.hat_color} r={r} back />
          <Hair kind={c.hair} color={c.hair_color} r={r} back />
          <circle r={r} fill={SKIN} stroke={INK} strokeWidth={Math.max(8, 0.03 * h)} />
          <circle cx={-r * 0.36 + r * 0.1} cy={-r * 0.1} r={Math.max(4, r * 0.11)} fill={INK} />
          <circle cx={r * 0.36 + r * 0.1} cy={-r * 0.1} r={Math.max(4, r * 0.11)} fill={INK} />
          {c.glasses && (
            <g fill="none" stroke={INK} strokeWidth={4}>
              <circle cx={-r * 0.36 + r * 0.1} cy={-r * 0.1} r={r * 0.28} />
              <circle cx={r * 0.36 + r * 0.1} cy={-r * 0.1} r={r * 0.28} />
              <path d={`M${-r * 0.08 + r * 0.1} ${-r * 0.1}L${r * 0.08 + r * 0.1} ${-r * 0.1}`} />
            </g>
          )}
          <Mouth face={speaking ? 'talk' : face} r={r} frame={frame} />
          <Hair kind={c.hair} color={c.hair_color} r={r} />
          <Hat kind={c.hat} color={c.hat_color} r={r} />
        </g>
      </g>
    </svg>
  );
};

export const figureBox = (size, c) => ({ height: size * c.height * 1.2, pad: 0.05 * size * c.height });
