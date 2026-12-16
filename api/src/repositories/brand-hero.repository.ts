import type { BrandHero, Prisma } from '@prisma/client';
import { cacheService } from '../services/cache.service';
import { prisma } from '../lib/database';

const CACHE_PREFIX = 'brandhero';
const getCacheKey = (key: string): string => `${CACHE_PREFIX}:${key}`;

const invalidateCache = async (): Promise<void> => {
  await Promise.all([
    cacheService.invalidatePattern(`${CACHE_PREFIX}:active*`),
    cacheService.invalidatePattern(`${CACHE_PREFIX}:id*`),
  ]);
};

export const getBrandHero = async (): Promise<BrandHero | null> => {
  return prisma.brandHero.findFirst({ orderBy: { updatedAt: 'desc' } });
};

export const getActiveBrandHero = async (): Promise<BrandHero | null> => {
  const cacheKey = getCacheKey('active:singleton');
  return cacheService.getOrSet(cacheKey, async () =>
    prisma.brandHero.findFirst({
      where: { isActive: true },
      orderBy: { updatedAt: 'desc' },
    }),
  );
};

export const upsertBrandHero = async (
  data: Prisma.BrandHeroUncheckedCreateInput,
): Promise<BrandHero> => {
  const existing = await prisma.brandHero.findFirst({
    orderBy: { updatedAt: 'desc' },
  });

  if (existing) {
    const updated = await prisma.brandHero.update({
      where: { id: existing.id },
      data,
    });
    await invalidateCache();
    return updated;
  }

  const created = await prisma.brandHero.create({ data });
  await invalidateCache();
  return created;
};

export const brandHeroRepository = {
  getBrandHero,
  getActiveBrandHero,
  upsertBrandHero,
};
