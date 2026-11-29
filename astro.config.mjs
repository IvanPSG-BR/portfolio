import { defineConfig } from 'astro/config';

import sitemap from '@astrojs/sitemap';
import mdx from '@astrojs/mdx';
import keystatic from '@keystatic/astro';
import tailwindcss from '@tailwindcss/vite';

// Keystatic local mode adds server routes for the admin UI. Include it only in
// dev so the production build stays fully static (no adapter required).
const isBuild =
  process.env.NODE_ENV === 'prod' || process.argv.includes('build');

// https://astro.build/config
export default defineConfig({
  site: `https://${import.meta.env.PUBLIC_DOMAIN}` ?? ``,
  integrations: [sitemap(), mdx(), ...(isBuild ? [] : [keystatic()])],

  vite: {
    plugins: [tailwindcss()]
  }
});
