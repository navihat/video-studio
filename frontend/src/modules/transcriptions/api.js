import { request } from "../../shared/api/client.js";

export const createTranscription = (formData) => request("/api/transcriptions", { method: "POST", body: formData });
export const getTranscription = (id) => request(`/api/transcriptions/${encodeURIComponent(id)}`);
