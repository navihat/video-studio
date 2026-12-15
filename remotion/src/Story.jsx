import { AbsoluteFill, Audio, interpolate, Sequence, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';

import { FONT } from './fonts.js';
import { FADE_FRAMES, Illustration } from './Illustration.jsx';
import { Overlay } from './Overlay.jsx';
import { Stage } from './Stage.jsx';
import { Subtitles } from './Subtitles.jsx';

const TITLE_SECONDS = 3;

const Title = ({ title }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const end = TITLE_SECONDS * fps;
  const opacity = interpolate(frame, [0, 10, end - 10, end], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  return (
    <AbsoluteFill style={{ alignItems: 'center', opacity }}>
      <div
        style={{
          position: 'absolute',
          top: 300,
          maxWidth: 860,
          fontFamily: FONT,
          fontWeight: 700,
          fontSize: 84,
          lineHeight: 1.2,
          textAlign: 'center',
          color: 'white',
          textShadow: '0 4px 24px rgba(0, 0, 0, 0.8)',
        }}
      >
        {title}
      </div>
    </AbsoluteFill>
  );
};

// Takes a project's manifest.json as its props (see backend/app/modules/projects).
export const Story = ({ title, scenes, audio, characters = [] }) => {
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ backgroundColor: 'black' }}>
      {audio && <Audio src={staticFile(audio.file)} />}
      {scenes.map((scene, index) => {
        const from = Math.round(scene.start_s * fps);
        const duration = Math.round(scene.end_s * fps) - from;
        // Runs on past its end so the next scene can fade in over it.
        return (
          <Sequence key={scene.id} from={from} durationInFrames={duration + FADE_FRAMES}>
            {scene.props.image || !scene.props.bg ? (
              <Illustration image={scene.props.image} index={index} durationInFrames={duration} />
            ) : (
              <Stage bg={scene.props.bg} actors={scene.props.actors} cast={characters} back={scene.props.overlay?.filter((e) => e.back)} />
            )}
            <Overlay items={scene.props.overlay?.filter((e) => !e.back)} label={scene.props.label} />
          </Sequence>
        );
      })}
      <Title title={title} />
      <Subtitles scenes={scenes} />
    </AbsoluteFill>
  );
};
