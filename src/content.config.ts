import { defineCollection, reference } from "astro:content";
import { z } from "astro/zod";
import { glob } from "astro/loaders";

const titleVerbByType = {
  servico: "Implantação",
  software: "Desenvolvimento",
  pipeline: "Automação",
} as const;

const projects = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/projects" }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    stack: z.array(z.string()).default([]),
    status: z
      .enum(["operacional", "experimental", "fora de serviço"])
      .default("operacional"),
    type: z.enum(["servico", "software", "pipeline"]),
    access: z.enum(["public", "private", "none"]),
    url: z.string().url().optional(),
    case: reference("blog").optional(),
    publishedAt: z.coerce.date(),
    pinned: z.boolean().default(false),
    placeholder: z.boolean().default(false),
  }).superRefine((data, ctx) => {
    if (data.access === "public" && !data.url) {
      ctx.addIssue({
        code: "custom",
        path: ["url"],
        message: "Projeto com acesso público exige uma URL.",
      });
    }

    const verb = titleVerbByType[data.type];
    if (!data.title.startsWith(`${verb} `)) {
      ctx.addIssue({
        code: "custom",
        path: ["title"],
        message: `Título de projeto ${data.type} deve começar com "${verb} ".`,
      });
    }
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

export const collections = { projects, blog };
