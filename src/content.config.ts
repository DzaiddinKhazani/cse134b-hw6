import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const projects = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/projects" }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    order: z.number(),
    jam: z.string(),
    engine: z.string(),
    role: z.string(),
    itchEmbedId: z.string().optional(),
    progress: z.number().min(0).max(100).optional(),
    thumbnail: z.string(),
    thumbnailAlt: z.string(),
  }),
});

export const collections = { projects };