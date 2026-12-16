import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { generateSEOMetadata } from "@/components/SEO";
import {
  BreadcrumbListJsonLd,
  ProductStructuredData,
} from "@/components/StructuredData";
import { resolveProductsRoute, type ProductsRoute } from "./data";
import {
  buildCrumbs,
  listingTitle,
  plainText,
  resolveImageUrl,
} from "./shared";
import ProductListingView from "./ProductListingView";
import ProductDetailView from "./ProductDetailView";

interface ProductsPageProps {
  params: Promise<{ path: string[] }>;
}

function routeMetadata(route: ProductsRoute, path: string[]): Metadata {
  const routePath = `/products/${path.join("/")}`;

  if (route.kind === "product") {
    const { product } = route;
    return generateSEOMetadata({
      title: product.name,
      description:
        plainText(product.shortDescription || product.description) || undefined,
      image:
        resolveImageUrl(product.images?.[0] || product.thumbnail) || undefined,
      path: routePath,
    });
  }

  const title = route.category?.metaTitle || listingTitle(route.genderSlug, route.categorySlug);
  const description =
    route.category?.metaDescription ||
    `Browse ${listingTitle(route.genderSlug, route.categorySlug)} at RaphArch — premium fashion, footwear and accessories with fast shipping and easy returns.`;

  return generateSEOMetadata({
    title,
    description,
    keywords: route.category?.keywords ?? undefined,
    path: routePath,
  });
}

export async function generateMetadata({
  params,
}: ProductsPageProps): Promise<Metadata> {
  const { path } = await params;
  const route = await resolveProductsRoute(path);
  if (!route) return {};
  return routeMetadata(route, path);
}

/**
 * Catch-all for anything under `/products`, so a product can live at any depth:
 *   /products/<gender>/<category>/<product-slug>
 *   /products/<category>/<product-slug>
 *   /products/<gender>/<category>
 *   /products/<gender>
 *
 * The path is resolved and fetched on the server; paths that match neither a
 * product nor a category slug 404.
 */
export default async function ProductsCatchAllPage({
  params,
}: ProductsPageProps) {
  const { path } = await params;
  const route = await resolveProductsRoute(path);

  if (!route) notFound();

  const routePath = `/products/${path.join("/")}`;

  if (route.kind === "product") {
    const crumbs = buildCrumbs(path);
    return (
      <>
        <ProductStructuredData product={route.product} path={path} />
        <BreadcrumbListJsonLd
          items={[
            { name: "Home", href: "/" },
            { name: "Products", href: "/products" },
            ...crumbs.map((crumb) => ({ name: crumb.label, href: crumb.href })),
            { name: route.product.name },
          ]}
        />
        <ProductDetailView
          product={route.product}
          path={path}
          related={route.related}
        />
      </>
    );
  }

  const crumbs = buildCrumbs(path);
  return (
    <>
      <BreadcrumbListJsonLd
        items={[
          { name: "Home", href: "/" },
          { name: "Products", href: "/products" },
          ...crumbs.map((crumb) => ({ name: crumb.label, href: crumb.href })),
        ]}
      />
      <ProductListingView
        key={path.join("/")}
        path={path}
        initialProducts={route.products}
      />
    </>
  );
}
