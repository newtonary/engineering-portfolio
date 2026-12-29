import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { divisionIds } from './data/divisions';

// Every project, investigation and paper is one folder in src/content/work.
// The build stops with a clear message if a required field is missing or misspelled.
const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Write a colour as # and six characters, for example #c51e2b');
const work = defineCollection({
  loader: glob({ pattern: '*/index.{md,mdx}', base: './src/content/work', generateId: ({ entry }) => entry.split('/')[0] }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      division: z.enum(divisionIds),
      alsoIn: z.array(z.enum(divisionIds)).default([]),
      /** Catalogue number inside the division: entry 3 in division 02 is shown as 02.03. Never reuse or change one. */
      entry: z.number().int().positive(),
      status: z.enum(['complete', 'preliminary', 'active', 'planned']),
      /** One or two sentences: what the work set out to do. Shown as the caption everywhere. */
      goal: z.string(),
      /** Catalogue description, two sentences: what the work is, the engineering problem, the method. */
      summary: z.string(),
      /** Principal discipline or method in a few words, shown beside the number. */
      discipline: z.string(),
      /** Shown before anything else on the page: every assumption, then two or three independent checks of each. */
      assumptions: z.object({
        /** Where the assumptions come from. */
        basis: z.string(),
        /** How they were checked, and what was added after the original work. */
        method: z.string(),
        items: z.array(z.object({
          name: z.string(),
          claim: z.string(),
          source: z.string(),
          checks: z.array(z.object({ by: z.string(), found: z.string() })).min(2).max(3),
          verdict: z.enum(['holds', 'limited', 'revised', 'open']),
          ruling: z.string(),
        })).min(1),
      }).optional(),
      /** Only for accidents: shown before and after the page. */
      memorial: z.object({ opening: z.string(), closing: z.string() }).optional(),
      /** What came out of it, for search results and cards. */
      outcome: z.string().optional(),
      /** A page or app outside this site, shown as the main button. */
      link: z.object({ label: z.string(), href: z.url() }).optional(),
      /** Button at the top that scrolls to a section of the same page. `to` is the heading's id, such as take-it-apart. */
      jump: z.object({ label: z.string(), to: z.string() }).optional(),
      /** Optional colours for this page only. ground: background, mark: graphics, text: small accent text, button: filled button. */
      theme: z.object({ ground: hex, mark: hex, text: hex, button: hex }).optional(),
      cover: image().optional(),
      /** Set a colour to show the whole image on that ground. Leave out to fill the frame and crop. */
      coverGround: z.string().optional(),
      coverAlt: z.string().default(''),
      coverCredit: z.string().optional(),
      facts: z.array(z.object({ label: z.string(), value: z.string() })).default([]),
      results: z.array(z.object({ value: z.string(), label: z.string() })).default([]),
      methods: z.array(z.string()).default([]),
      documents: z
        .array(z.object({ title: z.string(), file: z.string(), kind: z.enum(['Report', 'Drawing', 'Paper', 'Data']), pages: z.number(), note: z.string() }))
        .default([]),
    }),
});

export const collections = { work };
