import type { Metadata } from 'next';
import { generateSEOMetadata } from '@/components/SEO';
import { FaqPageJsonLd } from '@/components/StructuredData';

export const revalidate = 3600;

export const metadata: Metadata = generateSEOMetadata({
  title: 'Frequently Asked Questions',
  description:
    'Answers to frequently asked questions about RaphArch orders, shipping, returns, payments and our premium fashion and footwear collections.',
  path: '/faq',
});

interface FaqRow {
  question: string;
  answer: string;
  order: number;
  isActive: boolean;
}

async function fetchActiveFaqs(): Promise<FaqRow[]> {
  try {
    const base =
      process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:9999';
    const res = await fetch(`${base}/api/v1/faqs`, {
      next: { revalidate: 3600 },
    });
    if (!res.ok) return [];
    const json = await res.json();
    if (!Array.isArray(json.data)) return [];
    return json.data
      .filter((faq: FaqRow) => faq?.isActive !== false && faq?.question)
      .sort((a: FaqRow, b: FaqRow) => (a.order ?? 0) - (b.order ?? 0));
  } catch {
    return [];
  }
}

export default async function FaqLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const faqs = await fetchActiveFaqs();
  return (
    <>
      <FaqPageJsonLd
        faqs={faqs.map((faq) => ({
          question: faq.question,
          answer: faq.answer,
        }))}
      />
      {children}
    </>
  );
}
