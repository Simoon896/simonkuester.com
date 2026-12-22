import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';
import { PRINTS } from './lib/prints';

// The ink-dot picture on the Work wall and at the top of the entry's page (src/lib/prints.ts). `fork`, `links` and `targets`
// are drawn; `photo` prints a photo. An entry that names none gets its cover photo, or no
// picture at all.
const print = {
  print: z.enum(PRINTS).optional(),
  // the photo to print, if it isn't the cover image. From this site's own address
  printPhoto: z.string().startsWith('/').optional(),
  // moves the photo up (above 0) or down inside its box, as a share of its height
  printShift: z.number().min(-0.5).max(0.5).default(0),
};

const posts = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/posts' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    summary: z.string(),
    // one plain sentence for the Work wall, under the title
    line: z.string().optional(),
    tags: z.array(z.string()).default([]),
    coverImage: z.string().optional(),
    coverAlt: z.string().optional(),
    ...print,
    draft: z.boolean().default(false),
  }),
});

const projects = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    period: z.string(),
    tools: z.array(z.string()).default([]),
    summary: z.string(),
    // one plain sentence for the Work wall, under the title
    line: z.string().optional(),
    links: z.array(z.object({ label: z.string(), url: z.string().url() })).default([]),
    coverImage: z.string().optional(),
    ...print,
    featured: z.boolean().default(false),
    order: z.number().default(0),
    // the built-in interactive pictures in the write-up, and the heading each one follows
    pictures: z.array(z.object({ show: z.enum(['loop', 'alerts', 'contain', 'trace']), after: z.string() })).default([]),
  }),
});

// Cases: each one takes a real incident and works through it from the defender's
// side. A case file holds the overview (its body), the goal, what will exist by
// the end and the planned parts (four: what happened, would my tenant have the
// same weak spots, the fix, how you'd notice).
const cases = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/cases' }),
  schema: z.object({
    number: z.number().int().min(1),
    title: z.string(),
    summary: z.string(),
    question: z.string().optional(),
    goal: z.string().default(''),
    wins: z.array(z.object({ text: z.string(), part: z.number().int().min(1) })).default([]),
    parts: z.array(z.object({ title: z.string(), summary: z.string() })).default([]),
    // one flat colour per part, in order
    colours: z.array(z.string().regex(/^#[0-9a-fA-F]{6}$/)).min(1),
    // which built-in picture to show beside the overview
    picture: z.enum(['leftover-access']).optional(),
    draft: z.boolean().default(false),
    // while still a draft: list it on the Cases page as coming soon (no link, no pages)
    announce: z.boolean().default(false),
  }),
});

// One part of a case, written up. `case` is the case's number and `part` is
// this part's number within it.
const caseParts = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/case-parts' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    summary: z.string(),
    case: z.number().int().min(1),
    part: z.number().int().min(1),
    // the answer in a few words, and one sentence to go with it
    verdict: z.string().optional(),
    verdictNote: z.string().optional(),
    repo: z.string().url().optional(),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),

    // A story told on a picture, moment by moment (part 1 of a case). `diagram` picks the
    // built-in picture, and the moments have to be in the order it expects. Every moment
    // names its sources by key; the page won't build if a key isn't in `sources`.
    diagram: z.enum(['midnight-blizzard']).optional(),
    before: z.object({ title: z.string(), plain: z.string() }).optional(),
    moments: z.array(z.object({
      when: z.string().optional(),
      title: z.string(),
      plain: z.string(),
      // short term and what's known about it; `backticks` show as code
      facts: z.array(z.object({ term: z.string(), text: z.string() })).default([]),
      // the report's exact words, checked against the source
      quote: z.string().optional(),
      sources: z.array(z.string()).default([]),
    })).default([]),
    sources: z.array(z.object({ key: z.string(), name: z.string(), href: z.url() })).default([]),
    // the small print under the picture
    note: z.string().optional(),

    // My own test tenant as a picture with an "As it was / With the fix" switch (parts 2
    // and 3): every account, app and setting a check looks at, with the check's name.
    tenant: z.object({
      title: z.string(),
      sub: z.string().optional(),
      // the line under the switch, for each state
      was: z.string(),
      fixed: z.string(),
      areas: z.array(z.object({
        name: z.string(),
        items: z.array(z.object({
          icon: z.enum(['user', 'app', 'key', 'setting']),
          name: z.string(),
          check: z.string(),
          // what the check found before the fix, and what it says after
          finding: z.string().optional(),
          fixed: z.string().optional(),
          // or, when it found nothing
          clean: z.string().optional(),
        })),
      })),
    }).optional(),
  }),
});

const highlights = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/highlights' }),
  schema: z.object({
    image: z.string(),
    caption: z.string(),
    link: z.string().optional(),
    order: z.number().default(0),
    draft: z.boolean().default(false),
  }),
});

export const collections = { posts, projects, cases, 'case-parts': caseParts, highlights };
