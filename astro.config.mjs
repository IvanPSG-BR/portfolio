import { defineConfig } from "astro/config";

import { WEBSITE } from "./src/data.ts";
import { LENS_IDS } from "./src/lib/lenses.ts";
import sitemap from "@astrojs/sitemap";
import mdx from "@astrojs/mdx";
import keystatic from "@keystatic/astro";
import tailwindcss from "@tailwindcss/vite";

const isBuild = process.env.NODE_ENV === "prod" ||
  process.argv.includes("build");

const baseUrl = `https://${WEBSITE.domains[0]}`;
const lensPattern = LENS_IDS.join("|");
const lensHomePattern = new RegExp(`/(${lensPattern})/?$`);
const lensProjectsPattern = new RegExp(`/(${lensPattern})/projetos/?$`);

export default defineConfig({
  site: baseUrl,
  integrations: [
    sitemap({
      serialize(item) {
        const url = item.url;

        if (lensHomePattern.test(url)) {
          return { ...item, changefreq: "weekly", priority: 0.8 };
        }

        if (lensProjectsPattern.test(url)) {
          return { ...item, changefreq: "weekly", priority: 0.7 };
        }

        if (/\/blog\/?$/.test(url)) {
          return { ...item, changefreq: "weekly", priority: 0.8 };
        }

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
