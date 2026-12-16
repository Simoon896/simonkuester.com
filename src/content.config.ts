import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';

const posts = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/posts' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    summary: z.string(),
    tags: z.array(z.string()).default([]),
    coverImage: z.string().optional(),
    coverAlt: z.string().optional(),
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
    links: z.array(z.object({ label: z.string(), url: z.string().url() })).default([]),
    coverImage: z.string().optional(),
    featured: z.boolean().default(false),
    order: z.number().default(0),
  }),
});

// Lab: a season takes one problem and builds the fix a step at a time.
// A season file holds the problem (its body is the overview), the goal, what will
// exist by the end and the planned steps.
const seasons = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/seasons' }),
  schema: z.object({
    number: z.number().int().min(1),
    title: z.string(),
    summary: z.string(),
    question: z.string().optional(),
    goal: z.string().default(''),
    wins: z.array(z.object({ text: z.string(), step: z.number().int().min(1) })).default([]),
    steps: z.array(z.object({ title: z.string(), summary: z.string() })).default([]),
    // one flat colour per step, in order
    colours: z.array(z.string().regex(/^#[0-9a-fA-F]{6}$/)).min(1),
    // which built-in picture of the problem to show beside the overview
    picture: z.enum(['leftover-access']).optional(),
    draft: z.boolean().default(false),
    // while still a draft: list it on the Lab page as coming soon (no link, no pages)
    announce: z.boolean().default(false),
  }),
});

// One step of a season: something that was built and tested, written up.
// `episode` is the step's number within its season.
const lab = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/lab' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    summary: z.string(),
    season: z.number().int().min(1),
    episode: z.number().int().min(1),
    // the answer in a few words, and one sentence to go with it
    verdict: z.string().optional(),
    verdictNote: z.string().optional(),
    repo: z.string().url().optional(),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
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

export const collections = { posts, projects, seasons, lab, highlights };
