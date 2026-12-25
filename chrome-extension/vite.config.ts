import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      input: {
        sidepanel: resolve("sidepanel.html"),
        popup: resolve("popup.html"),
        options: resolve("options.html"),
        background: resolve("src/background.ts"),
        content: resolve("src/content.ts")
      },
      output: {
        entryFileNames: "[name].js",
        chunkFileNames: "assets/[name]-[hash].js",
        assetFileNames: "assets/[name]-[hash][extname]"
      }
    },
    outDir: "dist",
    emptyOutDir: true
  }
});