import { z } from 'zod';

export const createArticleSchema = z.object({
  title: z.string().min(5).max(200),
  content: z.string().min(20),
  summary: z.string().max(1000).optional(),
  coverImage: z.string().url().optional(),
  image: z.string().url().optional(),
  category: z.enum(['news', 'buying_guide', 'market_trends', 'magazine_edition']),
  isFeatured: z.boolean().optional(),
  status: z.enum(['draft', 'published']).default('published'),
});

export const updateArticleSchema = createArticleSchema.partial();

export const articleQuerySchema = z.object({
  category: z.enum(['news', 'buying_guide', 'market_trends', 'magazine_edition']).optional(),
  search: z.string().optional(),
  sort: z.string().optional(),
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
});

export type CreateArticleInput = z.infer<typeof createArticleSchema>;
export type UpdateArticleInput = z.infer<typeof updateArticleSchema>;
export type ArticleQueryInput = z.infer<typeof articleQuerySchema>;
