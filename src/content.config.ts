import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const quizItem = z
  .object({
    q: z.string(),
    choices: z.array(z.string()).min(2).optional(),
    answer: z.number().int().optional(),
    numeric: z.number().optional(),
    tol: z.number().optional(),
    explain: z.string(),
  })
  .refine((v) => (v.choices && v.answer !== undefined) || v.numeric !== undefined, {
    message: 'quiz item needs choices+answer or numeric',
  });

const topics = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: './src/content/topics' }),
  schema: z.object({
    title: z.string(),
    tier: z.enum(['foundations', 'core', 'next', 'bio']),
    area: z.string(),
    order: z.number(),
    summary: z.string(),
    minutes: z.number(),
    prerequisites: z.array(z.string()).default([]),
    origins: z.array(z.object({ term: z.string(), era: z.string(), name: z.string(), story: z.string() })).default([]),
    realLife: z.array(z.object({ icon: z.string(), title: z.string(), text: z.string() })).default([]),
    flashcards: z.array(z.object({ front: z.string(), back: z.string() })).default([]),
    quiz: z.array(quizItem).default([]),
    exercises: z
      .array(
        z.object({
          id: z.string(),
          title: z.string(),
          prompt: z.string(),
          starter: z.string(),
          solution: z.string(),
          test: z.string(),
        }),
      )
      .default([]),
  }),
});

export const collections = { topics };
