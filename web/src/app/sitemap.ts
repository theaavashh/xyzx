import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';
import { API_BASE_URL } from './products/[...path]/shared';

export const revalidate = 3600;

interface CategoryNode {
  slug: string;
  isActive?: boolean;
  children?: CategoryNode[] | null;
}

interface ProductRow {
  slug: string;
  updatedAt?: string | null;
}

async function apiGet<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, { next: { revalidate: 3600 } });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

function collectCategoryPaths(nodes: CategoryNode[], prefix = '/products'): string[] {
  const paths: string[] = [];
  for (const node of nodes) {
    if (!node?.slug) continue;
    if (node.isActive !== false) paths.push(`${prefix}/${node.slug}`);
    if (Array.isArray(node.children) && node.children.length > 0) {
      paths.push(...collectCategoryPaths(node.children, prefix));
    }
  }
  return paths;
}

async function fetchProductPaths(): Promise<string[]> {
  const paths: string[] = [];
  const limit = 100;
  for (let page = 1; page <= 20; page += 1) {
    const json = await apiGet<{
      success: boolean;
      data: ProductRow[];
    }>(
      `${API_BASE_URL}/api/v1/products?isActive=true&limit=${limit}&page=${page}&sortBy=createdAt&sortOrder=desc`,
    );
    const rows = json?.success && Array.isArray(json.data) ? json.data : [];
    for (const row of rows) {
      if (row?.slug) paths.push(`/products/${row.slug}`);
    }
    if (rows.length < limit) break;
  }
  return paths;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const lastModified = new Date();

  const staticPages: MetadataRoute.Sitemap = [
    { url: SITE_URL, changeFrequency: 'daily', priority: 1 },
    { url: `${SITE_URL}/products/all`, changeFrequency: 'daily', priority: 0.9 },
    { url: `${SITE_URL}/products/women`, changeFrequency: 'daily', priority: 0.8 },
    { url: `${SITE_URL}/products/men`, changeFrequency: 'daily', priority: 0.8 },
    { url: `${SITE_URL}/about`, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${SITE_URL}/faq`, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${SITE_URL}/stores`, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${SITE_URL}/shipping`, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${SITE_URL}/size-guide`, changeFrequency: 'yearly', priority: 0.5 },
    { url: `${SITE_URL}/rewards`, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${SITE_URL}/contact-us`, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${SITE_URL}/privacy`, changeFrequency: 'yearly', priority: 0.4 },
    { url: `${SITE_URL}/cookie-policy`, changeFrequency: 'yearly', priority: 0.4 },
    { url: `${SITE_URL}/terms-of-service`, changeFrequency: 'yearly', priority: 0.4 },
    { url: `${SITE_URL}/terms-of-use`, changeFrequency: 'yearly', priority: 0.4 },
    { url: `${SITE_URL}/return-policy`, changeFrequency: 'yearly', priority: 0.4 },
    { url: `${SITE_URL}/returns-exchanges`, changeFrequency: 'yearly', priority: 0.4 },
    { url: `${SITE_URL}/refund`, changeFrequency: 'yearly', priority: 0.4 },
  ];

  const [categoryJson, productPaths] = await Promise.all([
    apiGet<{ success: boolean; data: CategoryNode[] }>(
      `${API_BASE_URL}/api/v1/categories/hierarchy`,
    ),
    fetchProductPaths(),
  ]);

  const categoryPaths =
    categoryJson?.success && Array.isArray(categoryJson.data)
      ? collectCategoryPaths(categoryJson.data)
      : [];

  const categoryEntries: MetadataRoute.Sitemap = categoryPaths.map((path) => ({
    url: `${SITE_URL}${path}`,
    lastModified,
    changeFrequency: 'weekly',
    priority: 0.8,
  }));

  const productEntries: MetadataRoute.Sitemap = productPaths.map((path) => ({
    url: `${SITE_URL}${path}`,
    lastModified,
    changeFrequency: 'weekly',
    priority: 0.7,
  }));

  return [...staticPages, ...categoryEntries, ...productEntries];
}
