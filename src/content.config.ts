import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// One Markdown file per trip. Each one becomes a story page at /rides/<file name>/.
const trips = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/trips' }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    when: z.string().optional(),
    /** Places along the way, in order. */
    route: z.array(z.object({ name: z.string(), note: z.string().optional() })).default([]),
    /** The drawing shown until there are photos in src/assets/photos/<file name>/. */
    art: z.enum(['mountains', 'ghat', 'coast']),
    order: z.number(),
    /** A draft page says so and is kept out of search engines. */
    draft: z.boolean().default(false),
  }),
});

export const collections = { trips };
