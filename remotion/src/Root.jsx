import { Composition } from 'remotion';

import { sample } from './sample.js';
import { Story } from './Story.jsx';

// Length and size come from the manifest, so every project renders at its own duration.
const calculateMetadata = ({ props }) => {
  const { fps, width, height } = props.format;
  const seconds = props.audio?.duration_s ?? props.scenes.at(-1)?.end_s ?? 1;
  return { durationInFrames: Math.max(1, Math.round(seconds * fps)), fps, width, height };
};

export const Root = () => (
  <Composition
    id="Story"
    component={Story}
    durationInFrames={90}
    fps={30}
    width={1080}
    height={1920}
    defaultProps={sample}
    calculateMetadata={calculateMetadata}
  />
);
