import { postJson, request } from "../../shared/api/client.js";

const send = (method, body) => ({ method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
const path = (id) => `/api/projects/${encodeURIComponent(id)}`;

export const listProjects = () => request("/api/projects");
export const createProject = (title) => postJson("/api/projects", { title });
export const getProject = (id) => request(path(id));
export const updateProject = (id, body) => request(path(id), send("PATCH", body));
export const saveStoryboard = (id, body) => request(`${path(id)}/storyboard`, send("PUT", body));
export const attachNarration = (id, audioId) => request(`${path(id)}/narration`, send("PUT", { audio_id: audioId }));
export const listSkills = () => request("/api/skills");
export const deleteSkill = (id) => request(`/api/skills/${encodeURIComponent(id)}`, { method: "DELETE" });
export const uploadSkill = (file) => {
  const body = new FormData();
  body.set("file", file);
  return request("/api/skills", { method: "POST", body });
};
export const deleteProject = (id) => request(path(id), { method: "DELETE" });

/** URL of a file inside a project folder, e.g. "audio/narration.wav". */
export const projectFileUrl = (id, file) => `/media/projects/${encodeURIComponent(id)}/${file}`;
