import { postJson } from "../../shared/api/client.js";

export const synthesize = ({ text, voice }) => postJson("/api/tts", { text, voice });
