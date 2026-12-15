import { request } from "../../shared/api/client.js";

export const createImage = (formData) => request("/api/images", { method: "POST", body: formData });
export const createImageBatch = (formData) => request("/api/images/batches", { method: "POST", body: formData });
export const createUpscale = (formData) => request("/api/images/upscales", { method: "POST", body: formData });
export const createErasure = (formData) => request("/api/images/erasures", { method: "POST", body: formData });
export const createInpaint = (formData) => request("/api/images/inpaints", { method: "POST", body: formData });
export const getImage = (id) => request(`/api/images/${encodeURIComponent(id)}`);
export const cancelImage = (id) => request(`/api/images/${encodeURIComponent(id)}`, { method: "DELETE" });
