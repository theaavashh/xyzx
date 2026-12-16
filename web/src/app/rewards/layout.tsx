import type { Metadata } from 'next';
import { generateSEOMetadata } from '@/components/SEO';

export const metadata: Metadata = generateSEOMetadata({
  title: 'Rewards Program',
  description:
    'Join the RaphArch rewards program and earn points on every purchase of premium fashion, footwear and accessories. Redeem points for exclusive rewards.',
  path: '/rewards',
});

export default function RewardsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
