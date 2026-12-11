import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const backend = `http://127.0.0.1:${process.env.PORT ?? 8000}`;

// `npm run dev` serves the UI on :5173 and forwards API/audio requests to the backend.
export default defineConfig({
  plugins: [react()],
  server: { proxy: { "/api": backend, "/media": backend } },
});
