import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';

import { FONT } from './fonts.js';

const MAX_WORDS = 6;
const CENTER_Y = 1430; // the 1300-1560 band is kept free of picture detail; below it the app's own buttons and caption cover the video
const SIDE_MARGIN = 110;
const HIGHLIGHT = '#ffd84d';

// The manifest times whole scenes, so words are spread over the speech by their length.
function buildChunks(scenes) {
  const chunks = [];
  for (const scene of scenes) {
    const words = scene.text.split(/\s+/).filter(Boolean);
    if (!words.length) continue;
    const end = scene.speech_end_s ?? scene.end_s;
    const total = words.reduce((sum, w) => sum + w.length + 1, 0);
    let used = 0;
    const timed = words.map((text) => {
      const start = scene.start_s + ((end - scene.start_s) * used) / total;
      used += text.length + 1;
      return { text, start };
    });
    for (let i = 0; i < timed.length; i += MAX_WORDS) {
      const group = timed.slice(i, i + MAX_WORDS);
      chunks.push({ words: group, start: group[0].start, end: timed[i + MAX_WORDS]?.start ?? end });
    }
  }
  return chunks;
}

export const Subtitles = ({ scenes }) => {
  const t = useCurrentFrame() / useVideoConfig().fps;
  const chunk = buildChunks(scenes).find((c) => t >= c.start && t < c.end);
  if (!chunk) return null;

  return (
    <AbsoluteFill style={{ justifyContent: 'flex-start', alignItems: 'center' }}>
      <div
        style={{
          position: 'absolute',
          top: CENTER_Y,
          transform: 'translateY(-50%)',
          maxWidth: 1080 - 2 * SIDE_MARGIN,
          padding: '24px 36px',
          borderRadius: 32,
          background: 'rgba(0, 0, 0, 0.55)',
          fontFamily: FONT,
          fontWeight: 700,
          fontSize: 68,
          lineHeight: 1.3,
          textAlign: 'center',
          color: 'white',
        }}
      >
        {chunk.words.map((word, i) => (
          <span key={i} style={{ color: word.start <= t ? HIGHLIGHT : 'white' }}>
            {word.text}
            {i < chunk.words.length - 1 ? ' ' : ''}
          </span>
        ))}
      </div>
    </AbsoluteFill>
  );
};
