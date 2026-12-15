// The storyboard is saved in the project on the server (see projects/api.js), so any browser can continue it.

export const MAX_SCENES = 50;
export const MAX_PROMPT_CHARS = 1000;
export const MAX_TEXT_CHARS = 5000;

// text is what the narrator reads; prompt is what the image is drawn from.
export const newScene = (prompt = "", text = "") => ({ id: crypto.randomUUID(), text, prompt, job: null, image: null });

export const MAX_EDIT_SIDE = 1024;
const MAX_HISTORY = 10;

/** Puts a job on a scene; a finished one replaces the image and keeps the old one for undo. */
export function withJob(scene, job) {
  if (job.status !== "done") return { ...scene, job };
  const history = scene.image ? [...(scene.history ?? []), scene.image].slice(-MAX_HISTORY) : scene.history;
  return { ...scene, job, image: job.result, history };
}

export const undo = (scene) => ({ ...scene, job: null, image: scene.history.at(-1), history: scene.history.slice(0, -1) });

export const isPending = (job) => job?.status === "queued" || job?.status === "running";

// The project keeps an image as "images/<name>.png"; the image tools address it by its /media/output URL.
const outputUrl = (file) => `/media/output/${file.split("/").pop()}`;

export const fromProject = (project) => ({
  systemPrompt: project.images.system_prompt,
  size: project.images.size,
  seed: project.images.seed,
  scenes: project.scenes.map((scene) => ({
    id: scene.id,
    text: scene.text,
    prompt: scene.props.prompt,
    job: null,
    image: scene.props.image && { url: outputUrl(scene.props.image), ...scene.props.image_info },
  })),
});

export const toProjectBody = ({ systemPrompt, size, seed, scenes }) => ({
  images: { system_prompt: systemPrompt, size, seed: seed === "" || seed == null ? null : Number(seed) },
  scenes: scenes.map(({ id, text, prompt, image }) => ({
    id,
    text,
    prompt,
    image: image && { url: image.url, width: image.width, height: image.height, seed: image.seed ?? null, elapsed_s: image.elapsed_s },
  })),
});
