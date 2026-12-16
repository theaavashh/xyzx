import type { Request } from 'express';

export interface ParsedQuery {
  page: number;
  limit: number;
  skip: number;
  filters: Record<string, string | undefined>;
  sortBy: string;
  sortOrder: 'asc' | 'desc';
}

export const parseQuery = (req: Request): ParsedQuery => {
  const query = req.query as Record<string, string | undefined>;

  const page = query.page || '1';
  const limit = query.limit || '10';
  const sortBy = query.sortBy || 'createdAt';
  const sortOrder = (query.sortOrder as 'asc' | 'desc') || 'desc';

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
  const skip = (pageNum - 1) * limitNum;

  const knownKeys = ['page', 'limit', 'sortBy', 'sortOrder'];
  const filters: Record<string, string | undefined> = {};

  const readValue = (value: unknown): string | undefined => {
    if (typeof value === 'string') return value;
    if (Array.isArray(value)) {
      const first = value.find((item) => typeof item === 'string');
      return typeof first === 'string' ? first : undefined;
    }
    return undefined;
  };

  const addFilter = (key: string, value: unknown): void => {
    if (!key || knownKeys.includes(key)) return;
    const parsed = readValue(value);
    if (parsed !== undefined) filters[key] = parsed;
  };

  for (const [key, value] of Object.entries(query)) {
    if (key.startsWith('filters.')) {
      addFilter(key.slice('filters.'.length), value);
    } else if (key === 'filters' && value && typeof value === 'object') {
      for (const [nestedKey, nestedValue] of Object.entries(
        value as Record<string, unknown>,
      )) {
        addFilter(nestedKey, nestedValue);
      }
    }
  }

  for (const [key, value] of Object.entries(query)) {
    if (key.startsWith('filters.') || key === 'filters') continue;
    if (filters[key] === undefined) addFilter(key, value);
  }

  return {
    page: pageNum,
    limit: limitNum,
    skip,
    filters,
    sortBy,
    sortOrder,
  };
};
