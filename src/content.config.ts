import { glob } from "astro/loaders";
import { defineCollection, z } from "astro:content";

const posts = defineCollection({
  // "01-my-post.md" -> "my-post", "fa/01-my-post.md" -> "fa/my-post" (Persian version, inherits date and draft)
  loader: glob({
    base: "./src/content/posts",
    pattern: "**/*.md",
    generateId: ({ entry }) => entry.replace(/^(fa\/)?\d+-/, "$1").replace(/\.md$/, ""),
  }),
  schema: z.object({
    title: z.string(),
    tags: z.string(),
    readingTime: z.string(),
    date: z.coerce.date().optional(),
    summary: z.string().optional(),
    image: z.string().optional(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { posts };
