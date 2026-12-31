import { defineCollection, reference } from "astro:content";
import { z } from "astro/zod";
import { glob } from "astro/loaders";
import { PROJECT_TYPES } from "./lib/lenses.ts";
import {
  PROJECT_ACCESSES,
  PROJECT_STATUSES,
  validateProjectRules,
} from "./lib/projects.ts";
import { BLOG_SOURCES } from "./lib/blog.ts";
import { BLOG_DIR } from "./lib/paths.ts";

const projects = defineCollection({
  loader: glob({ pattern: "**/*.json", base: "./src/content/projects" }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    stack: z.array(z.string()).default([]),
    status: z.enum(PROJECT_STATUSES).default("operacional"),
    type: z.enum(PROJECT_TYPES),
    access: z.enum(PROJECT_ACCESSES),
    url: z.url().optional(),
    repository: z.url().optional(),
    case: reference("blog").optional(),
    publishedAt: z.coerce.date(),
    pinned: z.boolean().default(false),
    placeholder: z.boolean().default(false),
  }).superRefine((data, ctx) => {
    for (const issue of validateProjectRules(data)) {
      ctx.addIssue({
        code: "custom",
        path: [issue.path],
        message: issue.message,
      });
    }
  }),
});

const blog = defineCollection({
  loader: glob({
    pattern: "*/index.{md,mdx}",
    base: `./${BLOG_DIR}`,
    generateId: ({ entry }) => entry.replace(/\/index\.(md|mdx)$/, ""),
  }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    publishedAt: z.coerce.date(),
    tags: z.array(z.string()).default([]),
    source: z.enum(BLOG_SOURCES).default("original"),
    draft: z.boolean(),
    pinned: z.boolean().default(false),
    placeholder: z.boolean().default(false),
  }),
});

export const collections = { projects, blog };
