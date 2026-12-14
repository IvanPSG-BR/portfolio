import { defineCollection } from "astro:content";
import { z } from "astro/zod";
import { glob } from "astro/loaders";

const homelab = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/homelab" }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    stack: z.array(z.string()).default([]),
    status: z
      .enum(["operacional", "experimental", "fora de serviço"])
      .default("operacional"),
    publishedAt: z.coerce.date(),
    order: z.number().default(0),
    placeholder: z.boolean().default(false),
  }),
});

const blog = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/blog" }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    publishedAt: z.coerce.date(),
    tags: z.array(z.string()).default([]),
    source: z.enum(["original", "linkedin", "instagram"]).default("original"),
    draft: z.boolean(),
    pinned: z.boolean().default(false),
    placeholder: z.boolean().default(false),
  }),
});

export const collections = { homelab, blog };
