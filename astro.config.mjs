import { defineConfig } from 'astro/config';

import sitemap from '@astrojs/sitemap';
import mdx from '@astrojs/mdx';
import keystatic from '@keystatic/astro';
import tailwindcss from '@tailwindcss/vite';

// Keystatic local mode adds server routes for the admin UI. Include it only in
// dev so the production build stays fully static (no adapter required).
const isBuild =
  process.env.NODE_ENV === 'prod' || process.argv.includes('build');

const domain = import.meta.env.PUBLIC_DOMAIN;
const baseUrl = domain ? `https://${domain}` : 'https://portfolio.ivanpsg.me';

// https://astro.build/config
export default defineConfig({
  site: baseUrl,
  integrations: [
    sitemap({
      serialize(item) {
        const url = item.url;

        // Home: highest priority, changes often.
        if (/^https?:\/\/[^/]+\/?$/.test(url)) {
          return { ...item, changefreq: 'daily', priority: 1.0 };
        }

        // Section indexes (homelab, blog).
        if (/\/(homelab|blog)\/?$/.test(url)) {
          return { ...item, changefreq: 'weekly', priority: 0.8 };
        }

        // Individual cases and posts.
        if (/\/(homelab|blog)\/.+/.test(url)) {
          return { ...item, changefreq: 'monthly', priority: 0.6 };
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
