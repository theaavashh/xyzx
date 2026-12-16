import type { Metadata } from 'next';
import { serializeJsonLd } from '@/lib/sanitize';
import { SITE_NAME, SITE_URL } from '@/lib/site';

const DEFAULT_DESCRIPTION =
  'Discover the latest in premium fashion, footwear, and accessories at RaphArch. Shop our collection of high-quality sneakers, clothing, and more with fast shipping and easy returns.';

interface SEOProps {
  title?: string;
  description?: string;
  keywords?: string[] | string;
  /** Absolute URL or site-relative path (e.g. `/faq`). Defaults to the home page OG image. */
  image?: string;
  /** Site-relative path used for the canonical URL and OG URL, e.g. `/faq`. `/` for home. */
  path?: string;
  type?: 'website' | 'article';
  noIndex?: boolean;
}

function absoluteUrl(urlOrPath: string): string {
  if (/^https?:\/\//.test(urlOrPath)) return urlOrPath;
  return new URL(urlOrPath, SITE_URL).toString();
}

export function generateSEOMetadata({
  title,
  description,
  keywords = [],
  image = '/og-image.png',
  path,
  type = 'website',
  noIndex = false,
}: SEOProps = {}): Metadata {
  const fullTitle = title ? `${title} | ${SITE_NAME}` : `${SITE_NAME} - Premium Fashion & Footwear`;
  const canonical = path ? absoluteUrl(path) : undefined;
  const ogImage = absoluteUrl(image);
  const desc = description || DEFAULT_DESCRIPTION;
  const keywordsValue = Array.isArray(keywords)
    ? keywords.join(', ')
    : typeof keywords === 'string'
      ? keywords
      : '';

  return {
    // `absolute` bypasses the root layout's `%s | RaphArch` template, which
    // would otherwise append a second " | RaphArch".
    title: { absolute: fullTitle },
    description: desc,
    keywords: keywordsValue,
    authors: [{ name: SITE_NAME }],
    creator: SITE_NAME,
    publisher: SITE_NAME,
    metadataBase: new URL(SITE_URL),
    alternates: canonical ? { canonical } : undefined,
    openGraph: {
      type,
      locale: 'en_US',
      url: canonical,
      title: fullTitle,
      description: desc,
      siteName: SITE_NAME,
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: fullTitle,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description: desc,
      images: [ogImage],
    },
    robots: {
      index: !noIndex,
      follow: !noIndex,
      googleBot: {
        index: !noIndex,
        follow: !noIndex,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
  };
}

export function StructuredData({ children }: { children: React.ReactNode }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(children) }}
    />
  );
}
