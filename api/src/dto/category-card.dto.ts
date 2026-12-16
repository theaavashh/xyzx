import { z } from 'zod';

export const categoryCardCreateSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200),
  buttonText: z.string().min(1, 'Button text is required').max(200),
  image: z.string().min(1, 'Image is required').max(1000),
  link: z.string().min(1, 'Link is required').max(500),
  order: z.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
});

export const categoryCardUpdateSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  buttonText: z.string().min(1).max(200).optional(),
  image: z.string().min(1).max(1000).optional(),
  link: z.string().min(1).max(500).optional(),
  order: z.number().int().min(0).optional(),
  isActive: z.boolean().optional(),
});

export const categoryCardReorderSchema = z.object({
  orders: z.array(z.object({
    id: z.string().uuid(),
    order: z.number().int().min(0),
  })).min(1),
});

export type CategoryCardCreateDTO = z.infer<typeof categoryCardCreateSchema>;
export type CategoryCardUpdateDTO = z.infer<typeof categoryCardUpdateSchema>;
