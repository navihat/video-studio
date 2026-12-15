import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from 'remotion';

import { Figure } from './Figure.jsx';
import { FONT } from './fonts.js';
import { Overlay } from './Overlay.jsx';

const INK = '#1f2937';
const BACKGROUNDS = {
  cream: 'linear-gradient(#fffbeb, #fde68a)',
  dark: 'linear-gradient(#0f172a, #1e293b)',
  end: 'linear-gradient(#0f172a, #312e81)',
};

const Bubble = ({ text, from }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: frame - Math.round(from * fps), fps, config: { damping: 11, stiffness: 170 } });
  return (
    <div style={{ transform: `scale(${p})`, transformOrigin: 'bottom center', marginBottom: 6, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <div
        style={{
          maxWidth: 520,
          background: 'white',
          border: `6px solid ${INK}`,
          borderRadius: 36,
          padding: '16px 28px',
          fontFamily: FONT,
          fontWeight: 700,
          fontSize: 50,
          lineHeight: 1.2,
          textAlign: 'center',
          color: INK,
        }}
      >
        {text}
      </div>
      <div style={{ width: 28, height: 28, background: 'white', borderRight: `6px solid ${INK}`, borderBottom: `6px solid ${INK}`, transform: 'rotate(45deg)', marginTop: -17 }} />
    </div>
  );
};

// Where the figure stands at time t: each key with an x starts a walk there, in order.
const track = (actor, t) => {
  let x = actor.x;
  let flip = Boolean(actor.flip);
  let walking = false;
  for (const k of actor.keys) {
    if (k.x == null || t < k.at) continue;
    const dur = k.dur ?? 2;
    const p = Math.min(1, (t - k.at) / dur);
    const eased = p * p * (3 - 2 * p);
    flip = k.x < x ? true : k.x > x ? false : flip;
    walking = p < 1;
    x = x + (k.x - x) * eased;
    if (p < 1) break;
  }
  return { x, flip, walking };
};

const Actor = ({ actor, character }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const says = (actor.say ?? []).map((s, i, all) => ({ ...s, until: s.until ?? all[i + 1]?.at ?? s.at + 5 }));
  const saying = says.find((s) => t >= s.at && t < s.until);
  const { x, flip, walking } = track(actor, t);
  const h = (actor.size ?? 380) * character.height;
  return (
    <div style={{ position: 'absolute', left: x - h, bottom: 1920 - (actor.y ?? 1290) - 0.05 * h, width: h * 2, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      {saying && <Bubble key={saying.at} text={saying.t} from={saying.at} />}
      <Figure character={character} keys={actor.keys} size={actor.size ?? 380} flip={flip} seated={actor.seated} speaking={Boolean(saying)} walking={walking} />
    </div>
  );
};

// A scene drawn entirely by Remotion: flat background, floor and the cast's stick figures.
export const Stage = ({ bg = 'cream', actors = [], cast = [], back = [] }) => {
  const byId = Object.fromEntries(cast.map((c) => [c.id, c]));
  return (
    <AbsoluteFill style={{ background: BACKGROUNDS[bg] }}>
      {bg === 'cream' && <div style={{ position: 'absolute', left: 0, right: 0, top: 1300, bottom: 0, background: '#fcd34d' }} />}
      <Overlay items={back} />
      {actors.map((a, i) => byId[a.who] && <Actor key={i} actor={a} character={byId[a.who]} />)}
    </AbsoluteFill>
  );
};
