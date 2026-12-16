import { prisma } from '../lib/database';
import type { Prisma } from '@prisma/client';
import { getSquareConfig, isSquareConfigured } from '../config/env-config';
import { inventoryRepository } from '../repositories/inventory.repository';
import { logger } from '../utils/logger';
import {
  batchChangeInventory,
  resolveSquareLocationId,
  retrieveInStockCounts,
  squareRequest,
  type InventoryChange,
  type SquareInventoryCount,
} from './square.service';

type LedgerStatus = 'PROCESSING' | 'PROCESSED' | 'IGNORED' | 'FAILED';

/**
 * Claim an event so side effects run at most once.
 *
 * Square and Stripe both redeliver until they see a 2xx, and retries can also
 * arrive after a timeout that happened *after* we committed the work. The
 * unique (provider, eventId) row is what makes that safe. On failure the row is
 * released so a later retry is free to try again.
 */
export const runOnce = async <T>(
  provider: string,
  eventId: string,
  type: string,
  payload: unknown,
  fn: () => Promise<T>,
): Promise<{ alreadyProcessed: boolean; result?: T }> => {
  try {
    await prisma.webhookEvent.create({
      data: { provider, eventId, type, payload: payload as Prisma.InputJsonValue, status: 'PROCESSING' },
    });
  } catch (error) {
    if ((error as { code?: string }).code === 'P2002') {
      return { alreadyProcessed: true };
    }
    throw error;
  }

  try {
    const result = await fn();
    await prisma.webhookEvent.update({
      where: { provider_eventId: { provider, eventId } },
      data: { status: 'PROCESSED' },
    });
    return { alreadyProcessed: false, result };
  } catch (error) {
    await prisma.webhookEvent
      .delete({ where: { provider_eventId: { provider, eventId } } })
      .catch(() => undefined);
    throw error;
  }
};

export const markWebhookEvent = async (
  provider: string,
  eventId: string,
  status: LedgerStatus,
  error?: string,
): Promise<void> => {
  await prisma.webhookEvent.updateMany({
    where: { provider, eventId },
    data: { status, ...(error !== undefined && { error }) },
  });
};

/** Minor units for the configured currency (2-decimal currencies). */
const toMinorUnits = (amount: number): number => Math.round((amount || 0) * 100);

const variantLabel = (variant: { color: string | null; size: string | null; pattern: string | null; sku: string | null }): string => {
  const parts = [variant.color, variant.size, variant.pattern].filter(Boolean) as string[];
  if (parts.length > 0) return parts.join(' / ');
  return variant.sku || 'Default';
};

const collapseToOneCountPerVariation = (counts: SquareInventoryCount[]): SquareInventoryCount[] => {
  const config = getSquareConfig();
  const byVariation = new Map<string, SquareInventoryCount>();

  for (const count of counts) {
    if (!count.catalog_object_id || count.catalog_object_type === 'ITEM') continue;
    if (config.locationId && count.location_id && count.location_id !== config.locationId) continue;

    const existing = byVariation.get(count.catalog_object_id);
    // Keep the newest calculation; ISO-8601 UTC strings compare correctly.
    if (
      !existing ||
      (count.calculated_at &&
        existing.calculated_at &&
        count.calculated_at > existing.calculated_at)
    ) {
      byVariation.set(count.catalog_object_id, count);
    }
  }

  return [...byVariation.values()];
};

export interface LocalStockResult {
  applied: Array<{
    catalogObjectId: string;
    productId: string;
    variantId: string | null;
    previousQuantity: number;
    quantity: number;
  }>;
  unchanged: number;
  unmapped: string[];
}

/**
 * Direction A: Square is authoritative, so write its absolute IN_STOCK value
 * over the local quantity rather than applying a delta. Absolute writes cannot
 * drift and are naturally idempotent under webhook redelivery.
 */
export const applySquareCountsToLocal = async (
  counts: SquareInventoryCount[],
): Promise<LocalStockResult> => {
  const target = collapseToOneCountPerVariation(counts);
  const result: LocalStockResult = { applied: [], unchanged: 0, unmapped: [] };

  for (const count of target) {
    const catalogObjectId = count.catalog_object_id;
    const quantity = Number.parseInt(count.quantity ?? '', 10);
    const safeQuantity = Number.isFinite(quantity) ? Math.max(0, quantity) : 0;

    const variant = await prisma.productVariant.findUnique({
      where: { squareItemVariationId: catalogObjectId },
      select: { id: true, quantity: true, productId: true },
    });

    if (variant) {
      if (variant.quantity === safeQuantity) {
        result.unchanged += 1;
        continue;
      }
      const update = await inventoryRepository.updateVariantStock(variant.id, {
        quantity: safeQuantity,
        changeType: 'STOCK_ADJUSTED',
        source: 'STORE',
        reason: 'Square POS inventory sync',
      });
      result.applied.push({
        catalogObjectId,
        productId: variant.productId,
        variantId: variant.id,
        previousQuantity: update.previousQuantity,
        quantity: safeQuantity,
      });
      continue;
    }

    const product = await prisma.product.findUnique({
      where: { squareItemVariationId: catalogObjectId },
      select: { id: true, quantity: true, manageStock: true },
    });

    if (product) {
      if (product.quantity === safeQuantity) {
        result.unchanged += 1;
        continue;
      }
      if (!product.manageStock) {
        result.unchanged += 1;
        continue;
      }
      try {
        const update = await inventoryRepository.updateStock(product.id, {
          quantity: safeQuantity,
          changeType: 'STOCK_ADJUSTED',
          source: 'STORE',
          reason: 'Square POS inventory sync',
        });
        result.applied.push({
          catalogObjectId,
          productId: product.id,
          variantId: null,
          previousQuantity: update.previousQuantity,
          quantity: safeQuantity,
        });
      } catch (error) {
        logger.warn('Square sync skipped a product', {
          catalogObjectId,
          productId: product.id,
          error: (error as Error).message,
        });
      }
      continue;
    }

    result.unmapped.push(catalogObjectId);
  }

  return result;
};

/**
 * Entry point for `inventory.count.updated`.
 *
 * The webhook only tells us *what changed*; the quantities it carries can be a
 * before/after pair, so we re-read IN_STOCK from Square and apply that.
 */
export const syncLocalStockFromSquare = async (
  payloadCounts: SquareInventoryCount[],
): Promise<LocalStockResult & { readFromSquare: number }> => {
  const config = getSquareConfig();
  const ids = [
    ...new Set(
      payloadCounts
        .map((count) => count.catalog_object_id)
        .filter((id): id is string => Boolean(id) && !id.startsWith('#')),
    ),
  ];

  if (ids.length === 0) {
    return { applied: [], unchanged: 0, unmapped: [], readFromSquare: 0 };
  }

  const payloadLocations = [...new Set(payloadCounts.map((c) => c.location_id).filter(Boolean))] as string[];
  const locationIds = config.locationId ? [config.locationId] : payloadLocations;

  const resolved = await retrieveInStockCounts(ids, locationIds);
  const result = await applySquareCountsToLocal(resolved);

  if (result.unmapped.length > 0) {
    logger.warn('Square inventory event referenced unmapped catalog objects', {
      catalogObjectIds: result.unmapped,
      hint: 'Run POST /api/v1/square/catalog/sync to map your products',
    });
  }

  return { ...result, readFromSquare: resolved.length };
};

export interface OrderPushResult {
  skipped?: string;
  pushed: number;
  unmapped: string[];
}

/**
 * Direction B: a website order paid through Stripe reduces Square's IN_STOCK
 * so the POS terminal sells from the same pool. Local stock is already deducted
 * at order creation, so this only mirrors the change into Square.
 */
export const pushOrderStockToSquare = async (order: {
  id: string;
  paidAt: Date | null;
  updatedAt: Date;
  orderItems: Array<{
    productId: string | null;
    variantId: string | null;
    quantity: number;
  }>;
}): Promise<OrderPushResult> => {
  if (!isSquareConfigured()) return { skipped: 'square-not-configured', pushed: 0, unmapped: [] };

  const locationId = await resolveSquareLocationId();
  const occurredAt = (order.paidAt ?? order.updatedAt).toISOString();
  const changes: InventoryChange[] = [];
  const unmapped: string[] = [];

  for (const item of order.orderItems) {
    if (!item.productId || item.quantity <= 0) continue;

    let variationId: string | null = null;

    if (item.variantId) {
      const variant = await prisma.productVariant.findUnique({
        where: { id: item.variantId },
        select: { squareItemVariationId: true },
      });
      variationId = variant?.squareItemVariationId ?? null;
    }

    if (!variationId) {
      const product = await prisma.product.findUnique({
        where: { id: item.productId },
        select: { squareItemVariationId: true },
      });
      variationId = product?.squareItemVariationId ?? null;
    }

    if (!variationId) {
      unmapped.push(`${item.productId}${item.variantId ? `:${item.variantId}` : ''}`);
      continue;
    }

    changes.push({
      type: 'ADJUSTMENT',
      adjustment: {
        catalog_object_id: variationId,
        from_location_id: locationId,
        to_location_id: locationId,
        from_state: 'IN_STOCK',
        to_state: 'SOLD',
        quantity: String(item.quantity),
        occurred_at: occurredAt,
      },
    });
  }

  if (changes.length === 0) {
    return { skipped: unmapped.length > 0 ? 'items-not-mapped' : 'nothing-to-push', pushed: 0, unmapped };
  }

  await batchChangeInventory(`order-stock:${order.id}`, changes);

  logger.info('Pushed online sale stock to Square', {
    orderId: order.id,
    pushed: changes.length,
    unmapped: unmapped.length,
  });

  return { pushed: changes.length, unmapped };
};

export const syncOrderStockForPaymentIntent = async (
  stripePaymentIntentId: string,
): Promise<{ alreadyProcessed: boolean; result?: OrderPushResult }> => {
  const order = await prisma.order.findUnique({
    where: { stripePaymentIntentId },
    include: { orderItems: true },
  });

  if (!order) return { alreadyProcessed: false, result: { skipped: 'order-not-found', pushed: 0, unmapped: [] } };

  return runOnce('square-push', `order:${order.id}`, 'order.stock.push', { orderId: order.id }, () =>
    pushOrderStockToSquare(order),
  );
};

export interface CatalogSyncResult {
  productsScanned: number;
  productsCreated: number;
  productsUpdated: number;
  variationsMapped: number;
  stockPushed: number;
}

const chunkByObjectCount = <T>(items: T[], measure: (item: T) => number, max: number): T[][] => {
  const chunks: T[][] = [];
  let current: T[] = [];
  let size = 0;

  for (const item of items) {
    const itemSize = measure(item);
    if (current.length > 0 && size + itemSize > max) {
      chunks.push(current);
      current = [];
      size = 0;
    }
    current.push(item);
    size += itemSize;
  }

  if (current.length > 0) chunks.push(current);
  return chunks;
};

/**
 * Pushes the local catalog into Square and stores the returned ids.
 *
 * `syncStock` writes local quantities into Square as PHYSICAL_COUNT. Leave it
 * on for a first-time sync: if Square starts at 0 the very first POS webhook
 * would otherwise overwrite your local stock with 0. Turn it off only when
 * Square is already the authority and you do not want to disturb its counts.
 */
export const syncCatalogToSquare = async ({
  productIds,
  limit,
  syncStock = true,
}: {
  productIds?: string[];
  limit?: number;
  syncStock?: boolean;
} = {}): Promise<CatalogSyncResult> => {
  if (!isSquareConfigured()) throw new Error('SQUARE_ACCESS_TOKEN is not configured');

  const config = getSquareConfig();
  const locationId = await resolveSquareLocationId();

  const products = await prisma.product.findMany({
    where: {
      manageStock: true,
      ...(productIds && productIds.length > 0 ? { id: { in: productIds } } : {}),
    },
    include: { productVariants: { where: { isActive: true } } },
    ...(limit ? { take: limit } : {}),
    orderBy: { updatedAt: 'desc' },
  });

  type ItemGroup = {
    productId: string;
    object: Record<string, unknown>;
    variationRefs: Array<{ clientIds: string[]; localQuantity: number }>;
  };

  const groups: ItemGroup[] = products.map((product) => {
    const itemClientId = product.squareItemId ?? `#product:${product.id}`;
    const variants = product.productVariants;

    const variationObjects =
      variants.length > 0
        ? variants.map((variant) => ({
            clientId: `#variant:${variant.id}`,
            quantity: variant.quantity,
            object: {
              type: 'ITEM_VARIATION',
              ...(variant.squareItemVariationId && { id: variant.squareItemVariationId }),
              present_at_all_locations: true,
              item_variation_data: {
                item_id: itemClientId,
                name: variantLabel(variant),
                pricing_type: 'FIXED_PRICING',
                price_money: {
                  amount: toMinorUnits(variant.discountPrice ?? variant.price),
                  currency: config.currency,
                },
                ...(variant.sku && { sku: variant.sku }),
                track_inventory: true,
              },
            },
          }))
        : [
            {
              clientId: `#pvar:${product.id}`,
              quantity: product.quantity,
              object: {
                type: 'ITEM_VARIATION',
                ...(product.squareItemVariationId && { id: product.squareItemVariationId }),
                present_at_all_locations: true,
                item_variation_data: {
                  item_id: itemClientId,
                  name: 'Regular',
                  pricing_type: 'FIXED_PRICING',
                  price_money: {
                    amount: toMinorUnits(product.price),
                    currency: config.currency,
                  },
                  ...(product.sku && { sku: product.sku }),
                  track_inventory: true,
                },
              },
            },
          ];

    return {
      productId: product.id,
      object: {
        type: 'ITEM',
        ...(product.squareItemId && { id: product.squareItemId }),
        present_at_all_locations: true,
        item_data: {
          name: product.name,
          ...(product.description && { description: product.description }),
          variations: variationObjects.map((entry) => entry.object),
        },
      },
      variationRefs: variationObjects.map((entry) => ({
        clientIds: [entry.clientId],
        localQuantity: entry.quantity,
      })),
    };
  });

  // Square accepts 1000 objects per batch, and an item must stay with its own
  // variations because "#" ids only resolve inside a single batch.
  const batches = chunkByObjectCount(
    groups,
    (group) => 1 + (group.object.item_data as { variations: unknown[] }).variations.length,
    1000,
  );

  const mappedClientIds: string[] = [];

  for (const [index, batch] of batches.entries()) {
    const response = await squareRequest<{
      objects?: Array<{ id: string }>;
      id_mappings?: Array<{ client_object_id: string; object_id: string }>;
    }>('/v2/catalog/batch-upsert', {
      body: {
        idempotency_key: `catalog-sync-${Date.now()}-${index}`,
        batches: [{ objects: batch.map((group) => group.object) }],
      },
    });

    for (const mapping of response.id_mappings ?? []) {
      mappedClientIds.push(mapping.client_object_id);

      if (mapping.client_object_id.startsWith('#product:')) {
        await prisma.product.update({
          where: { id: mapping.client_object_id.slice('#product:'.length) },
          data: { squareItemId: mapping.object_id },
        });
      } else if (mapping.client_object_id.startsWith('#variant:')) {
        await prisma.productVariant.update({
          where: { id: mapping.client_object_id.slice('#variant:'.length) },
          data: { squareItemVariationId: mapping.object_id },
        });
      } else if (mapping.client_object_id.startsWith('#pvar:')) {
        await prisma.product.update({
          where: { id: mapping.client_object_id.slice('#pvar:'.length) },
          data: { squareItemVariationId: mapping.object_id },
        });
      }
    }
  }

  // Only "#"-prefixed client ids produce a mapping, and we only send "#" for an
  // item that had no squareItemId yet — so these are the newly created items.
  const productsCreated = mappedClientIds.filter((id) => id.startsWith('#product:')).length;
  const productsUpdated = products.length - productsCreated;

  // Re-read the mappings so stock can be pushed against the persisted ids.
  let stockPushed = 0;
  if (syncStock) {
    const mappedVariations = await prisma.productVariant.findMany({
      where: { squareItemVariationId: { not: null } },
      select: { squareItemVariationId: true, quantity: true },
    });
    const mappedProducts = await prisma.product.findMany({
      where: { squareItemVariationId: { not: null }, productVariants: { none: { isActive: true } } },
      select: { squareItemVariationId: true, quantity: true },
    });

    const stockTargets = [
      ...mappedVariations.map((v) => ({ id: v.squareItemVariationId as string, quantity: v.quantity })),
      ...mappedProducts.map((p) => ({ id: p.squareItemVariationId as string, quantity: p.quantity })),
    ];

    const changes: InventoryChange[] = stockTargets.map((target) => ({
      type: 'PHYSICAL_COUNT',
      physical_count: {
        catalog_object_id: target.id,
        state: 'IN_STOCK',
        location_id: locationId,
        quantity: String(Math.max(0, target.quantity)),
        occurred_at: new Date().toISOString(),
      },
    }));

    for (const [index, chunk] of chunkByObjectCount(changes, () => 1, 100).entries()) {
      await batchChangeInventory(`catalog-stock:${Date.now()}-${index}`, chunk);
      stockPushed += chunk.length;
    }
  }

  const result: CatalogSyncResult = {
    productsScanned: products.length,
    productsCreated,
    productsUpdated,
    variationsMapped: mappedClientIds.filter((id) => id.startsWith('#variant:') || id.startsWith('#pvar:')).length,
    stockPushed,
  };

  logger.info('Square catalog sync completed', { ...result, locationId });
  return result;
};

export const getSquareSyncStatus = async (): Promise<Record<string, unknown>> => {
  const config = getSquareConfig();
  const [totalProducts, mappedProducts, totalVariants, mappedVariants] = await Promise.all([
    prisma.product.count({ where: { manageStock: true } }),
    prisma.product.count({ where: { squareItemId: { not: null } } }),
    prisma.productVariant.count(),
    prisma.productVariant.count({ where: { squareItemVariationId: { not: null } } }),
  ]);

  return {
    configured: isSquareConfigured(),
    environment: config.environment,
    baseUrl: config.baseUrl,
    signatureKeyConfigured: Boolean(config.webhookSignatureKey),
    notificationUrl: config.notificationUrl,
    currency: config.currency,
    products: { mapped: mappedProducts, total: totalProducts },
    variants: { mapped: mappedVariants, total: totalVariants },
  };
};
