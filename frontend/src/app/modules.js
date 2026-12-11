// Feature registry: adding a feature = create src/modules/<name>/ and add one line here.
import tts from "../modules/tts/index.jsx";
import voices from "../modules/voices/index.jsx";

export const modules = [tts, voices];
export const defaultPath = modules[0].path;
