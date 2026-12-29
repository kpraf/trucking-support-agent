import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// `npm run dev` talks to the API on port 8010. The built site is served by the API itself.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: { "/chat": "http://127.0.0.1:8010", "/health": "http://127.0.0.1:8010" },
  },
});
