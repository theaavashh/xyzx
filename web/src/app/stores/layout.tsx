import type { Metadata } from 'next';
import { generateSEOMetadata } from '@/components/SEO';
import { StoreListJsonLd } from '@/components/StructuredData';

export const revalidate = 3600;

export const metadata: Metadata = generateSEOMetadata({
  title: 'Our Stores',
  description:
    'Visit a RaphArch store — find our locations, opening hours, and contact details. Experience premium fashion, footwear and accessories in person.',
  path: '/stores',
});

interface StoreRow {
  name: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  country: string;
  phone: string | null;
  email: string | null;
  isActive: boolean;
}

async function fetchStores(): Promise<StoreRow[]> {
  try {
    const base =
      process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:9999';
    const res = await fetch(`${base}/api/v1/public/store-locations/public`, {
      next: { revalidate: 3600 },
    });
    if (!res.ok) return [];
    const json = await res.json();
    if (!Array.isArray(json.data)) return [];
    return json.data.filter((store: StoreRow) => store?.isActive !== false);
  } catch {
    return [];
  }
}

export default async function StoresLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const stores = await fetchStores();
  return (
    <>
      <StoreListJsonLd
        stores={stores.map((store) => ({
          name: store.name,
          address: store.address,
          city: store.city,
          state: store.state,
          zip: store.zip,
          country: store.country,
          phone: store.phone,
          email: store.email,
        }))}
      />
      {children}
    </>
  );
}
