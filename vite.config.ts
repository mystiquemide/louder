import react from "@vitejs/plugin-react";
import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";

export default defineConfig(({ mode }) => {
  // The share picture needs a full address. Convex serves the app from the same name, ending in .site.
  const convex = loadEnv(mode, process.cwd()).VITE_CONVEX_URL ?? "";
  const site = convex.replace(/\.cloud\/?$/, ".site");
  return {
    plugins: [
      react(),
      { name: "site-address", transformIndexHtml: (html) => html.replace("%SITE%", site) },
    ],
  };
});
