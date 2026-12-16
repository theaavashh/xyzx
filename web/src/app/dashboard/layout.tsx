import type { Metadata } from 'next';
import { generateSEOMetadata } from '@/components/SEO';
import DashboardShell from './DashboardShell';

export const metadata: Metadata = generateSEOMetadata({
  title: 'Dashboard',
  noIndex: true,
});

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <DashboardShell>{children}</DashboardShell>;
}
