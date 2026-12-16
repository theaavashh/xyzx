import type { Request, RequestHandler, Response } from 'express';
import { brandHeroRepository } from '../repositories/brand-hero.repository';
import { asyncHandler, sendSuccess } from '../utils';

export const getBrandHero: RequestHandler = asyncHandler(
  async (_req: Request, res: Response) => {
    const data = await brandHeroRepository.getBrandHero();
    sendSuccess(res, data);
  },
);

export const getActiveBrandHero: RequestHandler = asyncHandler(
  async (_req: Request, res: Response) => {
    const data = await brandHeroRepository.getActiveBrandHero();
    sendSuccess(res, data);
  },
);

export const upsertBrandHero: RequestHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const {
      eyebrow,
      title,
      subtitle,
      description,
      buttonText,
      buttonLink,
      image,
      imageAlt,
      isActive,
    } = req.body;

    const updated = await brandHeroRepository.upsertBrandHero({
      eyebrow: eyebrow ?? null,
      title,
      subtitle: subtitle ?? null,
      description: description ?? null,
      buttonText: buttonText ?? null,
      buttonLink: buttonLink ?? null,
      image,
      imageAlt: imageAlt ?? null,
      isActive: isActive ?? true,
    });

    sendSuccess(res, updated, 'Brand hero updated successfully');
  },
);
