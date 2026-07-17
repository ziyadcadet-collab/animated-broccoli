import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// base: "./" => compatible Vercel ET GitHub Pages (sous-dossier /<repo>/)
export default defineConfig({
  plugins: [react()],
  base: "./",
});
