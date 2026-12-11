// Feature registry: adding a feature = create src/modules/<name>/ and add one line here.
import narrations from "../modules/narrations/index.jsx";
import transcriptions from "../modules/transcriptions/index.jsx";
import tts from "../modules/tts/index.jsx";
import voices from "../modules/voices/index.jsx";

export const modules = [tts, narrations, transcriptions, voices];
export const defaultPath = modules[0].path;
