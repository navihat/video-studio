import { postJson, request } from "../../shared/api/client.js";

export const createNarration = ({ lines, pause_s }) => postJson("/api/narrations", { lines, pause_s });
export const getNarration = (id) => request(`/api/narrations/${encodeURIComponent(id)}`);
