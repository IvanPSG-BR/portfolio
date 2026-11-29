import { defineCollection, z } from "astro:content";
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

const eventos = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/eventos" }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    role: z.string(),
    type: z.enum(["seminario", "extensao", "palestra"]).default("seminario"),
    date: z.coerce.date(),
    slidesUrl: z.string().url().optional(),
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
    draft: z.boolean().default(false),
    pinned: z.boolean().default(false),
    placeholder: z.boolean().default(false),
  }),
});

export const collections = { homelab, eventos, blog };
