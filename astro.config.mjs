import { defineConfig } from "astro/config";

import { DOMAINS } from "./src/data.ts";
import sitemap from "@astrojs/sitemap";
import mdx from "@astrojs/mdx";
import keystatic from "@keystatic/astro";
import tailwindcss from "@tailwindcss/vite";

// Keystatic local mode adds server routes for the admin UI. Include it only in
// dev so the production build stays fully static (no adapter required).
const isBuild = process.env.NODE_ENV === "prod" ||
  process.argv.includes("build");

const baseUrl = `https://${DOMAINS[0]}`;

export default defineConfig({
  site: baseUrl,
  integrations: [
    sitemap({
      serialize(item) {
        const url = item.url;

        // Home: highest priority, changes often.
        if (/^https?:\/\/[^/]+\/?$/.test(url)) {
          return { ...item, changefreq: "daily", priority: 1.0 };
        }

        // Lens homes.
        if (/\/(suporte|dev|automacao)\/?$/.test(url)) {
          return { ...item, changefreq: "weekly", priority: 0.8 };
        }

        // Lens catalogs.
        if (/\/(suporte|dev|automacao)\/projects\/?$/.test(url)) {
          return { ...item, changefreq: "weekly", priority: 0.7 };
        }

        // Blog index.
        if (/\/blog\/?$/.test(url)) {
          return { ...item, changefreq: "weekly", priority: 0.8 };
        }

        // Blog posts and cases.
        if (/\/blog\/.+/.test(url)) {
          return { ...item, changefreq: "monthly", priority: 0.6 };
        }

        return item;
      },
    }),
    mdx(),
    ...(isBuild ? [] : [keystatic()]),
  ],

  vite: {
    plugins: [tailwindcss()],
  },
});
