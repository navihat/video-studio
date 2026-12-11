// The voice picked on the tts page; the voices page can preselect one ("Dùng giọng này").
const KEY = "tts.voice";

export const getSelectedVoice = () => localStorage.getItem(KEY);
export const setSelectedVoice = (id) => localStorage.setItem(KEY, id);
