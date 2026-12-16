import crypto from 'crypto';
import { getSquareConfig } from '../config/env-config';
import { logger } from '../utils/logger';

export interface SquareError {
  category: string;
  code: string;
  detail?: string;
  field?: string;
}

export interface SquareInventoryCount {
  catalog_object_id: string;
  catalog_object_type?: string;
  location_id?: string;
  quantity?: string;
  state?: string;
  calculated_at?: string;
}

export class SquareApiError extends Error {
  readonly status: number;
  readonly errors: SquareError[];

  constructor(message: string, status: number, errors: SquareError[] = []) {
    super(message);
    this.name = 'SquareApiError';
    this.status = status;
    this.errors = errors;
  }
}

/**
 * Square signs `notificationUrl + rawBody` with HMAC-SHA-256 using the
 * subscription's signature key and base64-encodes it. The notification URL is a
 * literal input, so it must match the registered URL exactly — scheme, path,
 * trailing slash and casing.
 */
export const verifySquareSignature = ({
  rawBody,
  signature,
  signatureKey,
  notificationUrl,
}: {
  rawBody: string | Buffer;
  signature: string | undefined;
  signatureKey: string;
  notificationUrl: string;
}): boolean => {
  if (!signature || !signatureKey || !notificationUrl) return false;

  const expected = crypto
    .createHmac('sha256', signatureKey)
    .update(`${notificationUrl}${rawBody.toString('utf8')}`, 'utf8')
    .digest('base64');

  const expectedBuf = Buffer.from(expected, 'utf8');
  const providedBuf = Buffer.from(signature, 'utf8');

  if (expectedBuf.length !== providedBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, providedBuf);
};

export const squareRequest = async <T>(
  path: string,
  {
    method = 'POST',
    body,
  }: { method?: 'GET' | 'POST' | 'PUT' | 'DELETE'; body?: unknown } = {},
): Promise<T> => {
  const config = getSquareConfig();

  if (!config.accessToken) {
    throw new SquareApiError('SQUARE_ACCESS_TOKEN is not configured', 0);
  }

  const response = await fetch(`${config.baseUrl}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${config.accessToken}`,
      'Content-Type': 'application/json',
      'Square-Version': config.apiVersion,
    },
    ...(body !== undefined && { body: JSON.stringify(body) }),
  });

  const text = await response.text();
  const parsed = (text ? JSON.parse(text) : {}) as T;
  const parsedErrors = (parsed as { errors?: SquareError[] }).errors;

  if (!response.ok) {
    const detail = parsedErrors?.map((error) => error.detail || error.code).join('; ');
    throw new SquareApiError(
      `Square ${method} ${path} failed (${response.status})${detail ? `: ${detail}` : ''}`,
      response.status,
      parsedErrors ?? [],
    );
  }

  return parsed;
};

let cachedLocationId: string | null = null;

/**
 * Returns the Square location that owns inventory. Uses SQUARE_LOCATION_ID when
 * set, otherwise falls back to the merchant's main location so a fresh sandbox
 * works without extra configuration.
 */
export const resolveSquareLocationId = async (): Promise<string> => {
  const config = getSquareConfig();
  if (config.locationId) return config.locationId;
  if (cachedLocationId) return cachedLocationId;

  const { merchant } = await squareRequest<{ merchant?: Array<{ main_location_id?: string }> }>(
    '/v2/merchants',
    { method: 'GET' },
  );

  const mainLocationId = merchant?.find((entry) => entry.main_location_id)?.main_location_id;
  if (!mainLocationId) {
    throw new SquareApiError('Unable to resolve a Square location id', 404);
  }

  cachedLocationId = mainLocationId;
  return mainLocationId;
};

/**
 * Reads the authoritative IN_STOCK quantities straight from Square.
 *
 * The webhook payload alone is not safe to apply: for state changes (which is
 * exactly what a POS sale is — IN_STOCK -> SOLD) Square ships two counts, one
 * before and one after, so the IN_STOCK entry can be the stale pre-sale value.
 * Re-reading after the event removes that ambiguity and makes the handler
 * idempotent, since the value is absolute rather than a delta.
 */
export const retrieveInStockCounts = async (
  catalogObjectIds: string[],
  locationIds: string[] = [],
): Promise<SquareInventoryCount[]> => {
  if (catalogObjectIds.length === 0) return [];

  const requestedIds = new Set(catalogObjectIds);
  const requestedLocations = locationIds.length > 0 ? new Set(locationIds) : null;
  const collected: SquareInventoryCount[] = [];

  // 1000 ids per page, with a cursor for pages that still overflow.
  for (let index = 0; index < catalogObjectIds.length; index += 1000) {
    let pageCursor: string | undefined;

    do {
      const body: Record<string, unknown> = {
        states: ['IN_STOCK'],
        catalog_object_ids: catalogObjectIds.slice(index, index + 1000),
      };
      if (locationIds.length > 0) body.location_ids = locationIds;
      if (pageCursor) body.cursor = pageCursor;

      const page = await squareRequest<{
        counts?: SquareInventoryCount[];
        cursor?: string;
      }>('/v2/inventory/batch-retrieve-counts', { body });

      collected.push(...(page.counts ?? []));
      pageCursor = page.cursor;
    } while (pageCursor);
  }

  // Square silently drops the catalog_object_ids filter when none of the ids
  // are recognised and then returns every count at the location. A single
  // stale id would therefore resync the entire catalog, so intersect the
  // response with what we actually asked for.
  return collected.filter(
    (count) =>
      requestedIds.has(count.catalog_object_id) &&
      (!requestedLocations ||
        !count.location_id ||
        requestedLocations.has(count.location_id)),
  );
};

export interface InventoryChange {
  type: 'ADJUSTMENT' | 'PHYSICAL_COUNT';
  adjustment?: {
    catalog_object_id: string;
    from_location_id: string;
    to_location_id: string;
    from_state: string;
    to_state: string;
    quantity: string;
    occurred_at?: string;
    reason_id?: { type: string };
  };
  physical_count?: {
    catalog_object_id: string;
    state: string;
    location_id: string;
    quantity: string;
    occurred_at?: string;
  };
}

/** POST /v2/inventory/changes/batch-create — returns the resulting counts. */
export const batchChangeInventory = async (
  idempotencyKey: string,
  changes: InventoryChange[],
): Promise<SquareInventoryCount[]> => {
  if (changes.length === 0) return [];

  const response = await squareRequest<{ counts?: SquareInventoryCount[]; errors?: SquareError[] }>(
    '/v2/inventory/changes/batch-create',
    // Square caps a batch at 100 changes.
    { body: { idempotency_key: idempotencyKey, changes: changes.slice(0, 100) } },
  );

  return response.counts ?? [];
};
