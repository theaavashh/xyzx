import { permanentRedirect } from 'next/navigation';

// The catalog lives under the catch-all /products/[...path] route.
export default function ProductsPage() {
  permanentRedirect('/products/all');
}
