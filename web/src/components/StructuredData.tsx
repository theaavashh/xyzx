import { serializeJsonLd } from '@/lib/sanitize';
import { effectivePrice } from '@/lib/price';
import { SITE_NAME, SITE_URL } from '@/lib/site';
import { resolveImageUrl } from '@/app/products/[...path]/shared';

/** Price currency for structured data. Confirm against the store's actual currency. */
const PRICE_CURRENCY = 'AUD';

export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
    />
  );
}

export function OrganizationStructuredData() {
  return (
    <JsonLd
      data={{
        '@context': 'https://schema.org',
        '@type': 'Organization',
        name: SITE_NAME,
        url: SITE_URL,
        logo: `${SITE_URL}/og-image.png`,
        description: 'Premium fashion and footwear retailer',
      }}
    />
  );
}

export function WebsiteStructuredData() {
  return (
    <JsonLd
      data={{
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: SITE_NAME,
        url: SITE_URL,
        description: 'Premium fashion and footwear retailer',
      }}
    />
  );
}

interface ProductLdInput {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  shortDescription: string | null;
  price: number;
  originalPrice: number | null;
  quantity: number;
  images: string[] | null;
  thumbnail: string | null;
  variants?: { price?: number }[] | null;
  category?: { name: string; slug: string } | null;
  brandName?: string;
}

export function ProductStructuredData({
  product,
  path,
}: {
  product: ProductLdInput;
  path: string[];
}) {
  const images = (product.images ?? [])
    .map(resolveImageUrl)
    .filter(Boolean)
    .map((url) => (url.startsWith('http') ? url : `${SITE_URL}${url}`));
  const thumbnail = resolveImageUrl(product.thumbnail);
  const url = `${SITE_URL}/products/${path.join('/')}`;

  return (
    <JsonLd
      data={{
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: product.name,
        description:
          product.shortDescription || product.description || undefined,
        image: images.length > 0 ? images : undefined,
        url,
        sku: product.slug,
        brand: {
          '@type': 'Brand',
          name: product.brandName || SITE_NAME,
        },
        ...(product.category
          ? {
              category: product.category.name,
            }
          : {}),
        offers: {
          '@type': 'Offer',
          url,
          price: String(effectivePrice(product)),
          priceCurrency: PRICE_CURRENCY,
          ...(thumbnail ? { image: thumbnail } : {}),
          availability:
            product.quantity > 0
              ? 'https://schema.org/InStock'
              : 'https://schema.org/OutOfStock',
        },
      }}
    />
  );
}

export interface BreadcrumbItem {
  name: string;
  href?: string;
}

export function BreadcrumbListJsonLd({ items }: { items: BreadcrumbItem[] }) {
  return (
    <JsonLd
      data={{
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: items.map((item, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: item.name,
          ...(item.href ? { item: `${SITE_URL}${item.href}` } : {}),
        })),
      }}
    />
  );
}

export function FaqPageJsonLd({
  faqs,
}: {
  faqs: { question: string; answer: string }[];
}) {
  if (faqs.length === 0) return null;
  return (
    <JsonLd
      data={{
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.answer,
          },
        })),
      }}
    />
  );
}

export function StoreListJsonLd({
  stores,
}: {
  stores: {
    name: string;
    address: string;
    city?: string;
    state?: string;
    zip?: string;
    country?: string;
    phone?: string | null;
    email?: string | null;
    url?: string | null;
  }[];
}) {
  if (stores.length === 0) return null;
  return (
    <JsonLd
      data={{
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        itemListElement: stores.map((store, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          item: {
            '@type': 'Store',
            name: store.name,
            address: {
              '@type': 'PostalAddress',
              streetAddress: store.address,
              addressLocality: store.city,
              addressRegion: store.state,
              postalCode: store.zip,
              addressCountry: store.country,
            },
            ...(store.phone ? { telephone: store.phone } : {}),
            ...(store.email ? { email: store.email } : {}),
            ...(store.url ? { url: store.url } : {}),
          },
        })),
      }}
    />
  );
}
