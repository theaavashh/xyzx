import { z } from 'zod';

const emptyToUndefined = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess((v) => (v === '' ? undefined : v), schema);

export const brandHeroUpsertSchema = z.object({
  eyebrow: emptyToUndefined(z.string().max(200).optional()),
  title: z.string().min(1, 'Title is required').max(200),
  subtitle: emptyToUndefined(z.string().max(200).optional()),
  description: emptyToUndefined(z.string().max(2000).optional()),
  buttonText: emptyToUndefined(z.string().max(200).optional()),
  buttonLink: emptyToUndefined(z.string().max(500).optional()),
  image: z.string().min(1, 'Image is required').max(1000),
  imageAlt: emptyToUndefined(z.string().max(200).optional()),
  isActive: z.boolean().default(true),
});

export type BrandHeroUpsertDTO = z.infer<typeof brandHeroUpsertSchema>;
