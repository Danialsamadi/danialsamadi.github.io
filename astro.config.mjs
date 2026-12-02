// @ts-check
import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";

export default defineConfig({
  site: "https://0xdanis.com",
  integrations: [react(), sitemap()],
  redirects: { "/writing": "/blog" },
  // dev only: likes API lives in the Worker (`npx wrangler dev` on 8787)
  vite: { server: { proxy: { "/api": "http://localhost:8787" } } },
});
