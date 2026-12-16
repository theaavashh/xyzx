import type { Metadata } from 'next';
import { generateSEOMetadata } from '@/components/SEO';

export const metadata: Metadata = generateSEOMetadata({
  title: 'About Us',
  description:
    'Learn about RaphArch — our story, our stores, and our commitment to premium fashion, footwear and accessories with fast shipping and easy returns.',
  path: '/about',
});

export default function AboutLayout({ children }: { children: React.ReactNode }) {
  return children;
}
