interface PricedVariant {
  price?: number;
}

export interface PricedProduct {
  price: number;
  variants?: PricedVariant[] | null;
}

/**
 * Price to display: use base product price first; if not present,
 * fall back to the lowest priced variant.
 */
export function effectivePrice(product: PricedProduct): number {
  const basePrice = Number(product.price);
  if (Number.isFinite(basePrice) && basePrice > 0) {
    return basePrice;
  }

  const prices = (product.variants ?? [])
    .map((v) => v.price)
    .filter((p): p is number => typeof p === "number" && p > 0);
  return prices.length > 0 ? Math.min(...prices) : 0;
}
