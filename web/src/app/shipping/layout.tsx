import type { Metadata } from 'next';
import { generateSEOMetadata } from '@/components/SEO';

export const metadata: Metadata = generateSEOMetadata({
  title: 'Shipping & Delivery',
  description:
    'Shipping and delivery information for RaphArch orders — delivery timeframes, costs, and tracking. Fast shipping on premium fashion and footwear.',
  path: '/shipping',
});

export default function ShippingLayout({ children }: { children: React.ReactNode }) {
  return children;
}
