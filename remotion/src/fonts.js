import { continueRender, delayRender } from 'remotion';
// Same font as the web app's old reel renderer: Vietnamese diacritics render correctly.
import bold from '../../backend/assets/fonts/BeVietnamPro-Bold.ttf';

export const FONT = '"Be Vietnam Pro", sans-serif';

const handle = delayRender('Loading Be Vietnam Pro');
new FontFace('Be Vietnam Pro', `url(${bold})`, { weight: '700' })
  .load()
  .then((face) => {
    document.fonts.add(face);
    continueRender(handle);
  });
