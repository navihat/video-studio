import { request } from "../../shared/api/client.js";

export const listVoices = () => request("/api/voices");
export const cloneVoice = (formData) => request("/api/voices/clone", { method: "POST", body: formData });
export const deleteVoice = (id) => request(`/api/voices/${encodeURIComponent(id)}`, { method: "DELETE" });
