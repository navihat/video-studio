import { request } from "../../shared/api/client.js";

export const health = () => request("/api/health");
