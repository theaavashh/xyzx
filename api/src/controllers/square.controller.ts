import type { Request, RequestHandler, Response } from 'express';
import { asyncHandler, sendBadRequest, sendSuccess } from '../utils';
import { logger } from '../utils/logger';
import {
  getSquareSyncStatus,
  syncCatalogToSquare,
} from '../services/square-sync.service';

export const getSquareStatus: RequestHandler = asyncHandler(
  async (_req: Request, res: Response) => {
    sendSuccess(res, await getSquareSyncStatus());
  },
);

export const syncCatalog: RequestHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const { productIds, limit, syncStock } = (req.body ?? {}) as {
      productIds?: unknown;
      limit?: unknown;
      syncStock?: unknown;
    };

    if (productIds !== undefined && !Array.isArray(productIds)) {
      sendBadRequest(res, 'productIds must be an array of product ids');
      return;
    }

    if (limit !== undefined && (typeof limit !== 'number' || limit <= 0)) {
      sendBadRequest(res, 'limit must be a positive number');
      return;
    }

    try {
      const result = await syncCatalogToSquare({
        ...(Array.isArray(productIds) && productIds.length > 0 && { productIds: productIds as string[] }),
        ...(typeof limit === 'number' && { limit }),
        // Only forward an explicit value; the service default applies otherwise.
        ...(typeof syncStock === 'boolean' && { syncStock }),
      });

      logger.info('Square catalog sync requested', { ...result, requestedBy: req.user?.userId });
      sendSuccess(res, result, 'Catalog synced to Square');
    } catch (error) {
      const message = (error as Error).message;
      logger.error('Square catalog sync failed', undefined, error as Error);
      sendBadRequest(res, message);
    }
  },
);
