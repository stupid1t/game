import { existsSync, readdirSync } from "node:fs";
import { defineConfig } from "vite";
import { resolve } from "node:path";

const projectDirectory = import.meta.dirname;
const gamesDirectory = resolve(projectDirectory, "games");
const gamePages = readdirSync(gamesDirectory, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => resolve(gamesDirectory, entry.name, "index.html"))
  .filter((page) => existsSync(page));

export default defineConfig({
  build: {
    rollupOptions: {
      input: [resolve(projectDirectory, "index.html"), ...gamePages]
    }
  },
  server: {
    host: "0.0.0.0",
    port: 4173
  },
  preview: {
    host: "0.0.0.0",
    port: 4173
  }
});
