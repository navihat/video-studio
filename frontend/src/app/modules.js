// Feature registry: adding a feature = create src/modules/<name>/ and add one line here.
// group "workflow" + step n: a step of making a video, shown in order; group "tools": a standalone tool.
import direction from "../modules/direction/index.jsx";
import images from "../modules/images/index.jsx";
import narrations from "../modules/narrations/index.jsx";
import projects from "../modules/projects/index.jsx";
import transcriptions from "../modules/transcriptions/index.jsx";
import tts from "../modules/tts/index.jsx";
import videos from "../modules/videos/index.jsx";
import voiceover from "../modules/voiceover/index.jsx";
import voices from "../modules/voices/index.jsx";

export const modules = [projects, images, voiceover, videos, tts, narrations, transcriptions, voices, direction];
export const defaultPath = modules[0].path;
