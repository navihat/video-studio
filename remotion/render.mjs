// Renders one project: node render.mjs <project-id>
// Reads backend/data/projects/<id>/manifest.json and writes output/video.mp4 and the render status back to it.
import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const id = process.argv[2];
if (!/^[0-9a-f]{32}$/.test(id ?? '')) {
  console.error('Usage: node render.mjs <project-id>');
  process.exit(2);
}
const dir = path.resolve(here, '../backend/data/projects', id);
const manifestPath = path.join(dir, 'manifest.json');
if (!fs.existsSync(manifestPath)) {
  console.error(`No project ${id} in ${path.dirname(dir)}`);
  process.exit(2);
}

const readManifest = () => JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

// Re-reads the file first: the web app may have saved the project since the render began.
function patch(fields) {
  const manifest = { ...readManifest(), ...fields };
  fs.writeFileSync(`${manifestPath}.tmp`, JSON.stringify(manifest, null, 2));
  fs.renameSync(`${manifestPath}.tmp`, manifestPath);
}

function problems(manifest) {
  const found = [];
  if (!manifest.scenes.length) found.push('Dự án chưa có cảnh.');
  if (!manifest.audio) found.push('Dự án chưa có giọng đọc khớp với lời hiện tại.');
  manifest.scenes.forEach((scene, i) => {
    // Scenes directed with figures are drawn by Remotion (they have a bg) and need no image.
    if (!scene.props.image && !scene.props.bg) found.push(`Cảnh ${i + 1} chưa có ảnh.`);
  });
  return found;
}

const manifest = readManifest();
const missing = problems(manifest);
if (missing.length) {
  patch({ status: 'failed', error: `${missing.join(' ')} Hãy hoàn thiện dự án rồi dựng lại.` });
  console.error(missing.join('\n'));
  process.exit(1);
}

patch({ status: 'rendering', error: null, output: null });
try {
  // The project folder is the public dir, so "images/…" and "audio/…" in the manifest resolve as they are.
  const serveUrl = await bundle({ entryPoint: path.join(here, 'src/index.js'), publicDir: dir });
  const composition = await selectComposition({ serveUrl, id: 'Story', inputProps: manifest });
  fs.mkdirSync(path.join(dir, 'output'), { recursive: true });
  let last = -1;
  await renderMedia({
    composition,
    serveUrl,
    codec: 'h264',
    inputProps: manifest,
    outputLocation: path.join(dir, 'output/video.mp4'),
    onProgress: ({ progress }) => {
      const percent = Math.floor(progress * 100);
      if (percent !== last && percent % 10 === 0) console.log(`Rendered ${percent}%`);
      last = percent;
    },
  });
  patch({
    status: 'done',
    error: null,
    output: { file: 'output/video.mp4', duration_s: Math.round((composition.durationInFrames / composition.fps) * 100) / 100 },
  });
  console.log(`Done: ${path.join(dir, 'output/video.mp4')}`);
} catch (err) {
  patch({ status: 'failed', error: 'Dựng video không thành công. Xem chi tiết ở log của lệnh dựng.' });
  console.error(err);
  process.exit(1);
}
