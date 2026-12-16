import type { APIRoute } from "astro";
import { WEBSITE } from "../data.ts";

const body = `User-agent: *
Allow: /

Sitemap: https://${WEBSITE.domains[0]}/sitemap-index.xml
`;

export const GET: APIRoute = () =>
  new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
