import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from 'remotion';

export const FADE_FRAMES = 10;

// Slow push in or out, alternating by scene so neighbours do not move the same way.
export const Illustration = ({ image, index, durationInFrames }) => {
  const frame = useCurrentFrame();
  const scale = interpolate(frame, [0, durationInFrames], index % 2 === 0 ? [1, 1.12] : [1.12, 1], {
    extrapolateRight: 'clamp',
  });
  // Scenes stack in order, so fading each one in is a cross-fade over the previous one.
  const opacity = index === 0 ? 1 : interpolate(frame, [0, FADE_FRAMES], [0, 1], { extrapolateRight: 'clamp' });

  return (
    <AbsoluteFill style={{ opacity, overflow: 'hidden' }}>
      {image ? (
        <Img
          src={staticFile(image)}
          style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${scale})` }}
        />
      ) : (
        <AbsoluteFill style={{ background: 'linear-gradient(#0d1d23, #060d11)' }} />
      )}
    </AbsoluteFill>
  );
};
