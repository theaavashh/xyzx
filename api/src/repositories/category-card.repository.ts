import type { CategoryCard, Prisma } from '@prisma/client';
import { cacheService } from '../services/cache.service';
import { prisma } from '../lib/database';

const CACHE_PREFIX = 'categorycard';
const getCacheKey = (key: string): string => `${CACHE_PREFIX}:${key}`;

const invalidateCache = async (): Promise<void> => {
  await Promise.all([
    cacheService.invalidatePattern(`${CACHE_PREFIX}:active*`),
    cacheService.invalidatePattern(`${CACHE_PREFIX}:id*`),
  ]);
};

export const findActiveCategoryCards = async (): Promise<CategoryCard[]> => {
  const cacheKey = getCacheKey('active:all');
  return cacheService.getOrSet(cacheKey, async () =>
    prisma.categoryCard.findMany({
      where: { isActive: true },
      orderBy: [{ order: 'asc' }, { createdAt: 'desc' }],
    }),
  );
};

export const findAllCategoryCards = async (): Promise<CategoryCard[]> => {
  return prisma.categoryCard.findMany({
    orderBy: [{ order: 'asc' }, { createdAt: 'desc' }],
  });
};

export const findCategoryCardById = async (id: string): Promise<CategoryCard | null> => {
  const cacheKey = getCacheKey(`id:${id}`);
  return cacheService.getOrSet(cacheKey, async () =>
    prisma.categoryCard.findUnique({ where: { id } }),
  );
};

export const createCategoryCard = async (
  data: Prisma.CategoryCardCreateInput,
): Promise<CategoryCard> => {
  const item = await prisma.categoryCard.create({ data });
  await invalidateCache();
  return item;
};

export const updateCategoryCard = async (
  id: string,
  data: Prisma.CategoryCardUpdateInput,
): Promise<CategoryCard> => {
  const item = await prisma.categoryCard.update({ where: { id }, data });
  await invalidateCache();
  return item;
};

export const deleteCategoryCard = async (id: string): Promise<void> => {
  await prisma.categoryCard.delete({ where: { id } });
  await invalidateCache();
};

export const existsById = async (id: string): Promise<boolean> => {
  const count = await prisma.categoryCard.count({ where: { id } });
  return count > 0;
};

export const toggleCategoryCardStatus = async (id: string): Promise<CategoryCard> => {
  const item = await prisma.categoryCard.findUnique({ where: { id } });
  if (!item) throw new Error('Category card not found');
  const updated = await prisma.categoryCard.update({
    where: { id },
    data: { isActive: !item.isActive },
  });
  await invalidateCache();
  return updated;
};

export const reorderCategoryCards = async (
  orders: Array<{ id: string; order: number }>,
): Promise<void> => {
  await prisma.$transaction(
    orders.map(({ id, order }) =>
      prisma.categoryCard.update({ where: { id }, data: { order } }),
    ),
  );
  await invalidateCache();
};

export const categoryCardRepository = {
  findActiveCategoryCards,
  findAllCategoryCards,
  findCategoryCardById,
  createCategoryCard,
  updateCategoryCard,
  deleteCategoryCard,
  existsById,
  toggleCategoryCardStatus,
  reorderCategoryCards,
};
