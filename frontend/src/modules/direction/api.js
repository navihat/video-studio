import { request } from "../../shared/api/client.js";

export const saveDirection = (id, body) =>
  request(`/api/projects/${encodeURIComponent(id)}/direction`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
