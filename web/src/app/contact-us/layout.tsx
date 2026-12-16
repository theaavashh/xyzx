import type { Metadata } from 'next';
import { generateSEOMetadata } from '@/components/SEO';

export const metadata: Metadata = generateSEOMetadata({
  title: 'Contact Us',
  description:
    'Get in touch with RaphArch — contact our customer service team for help with orders, products, shipping and returns on premium fashion and footwear.',
  path: '/contact-us',
});

export default function ContactUsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
