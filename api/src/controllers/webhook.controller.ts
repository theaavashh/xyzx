import type { Request, RequestHandler, Response } from 'express';
import type { Prisma } from '@prisma/client';
import { prisma } from '../lib/database';
import { getSquareConfig } from '../config/env-config';
import { sendBadRequest, sendError, sendSuccess } from '../utils';
import { logger } from '../utils/logger';
import { verifySquareSignature, type SquareInventoryCount } from '../services/square.service';
import { markWebhookEvent, syncLocalStockFromSquare } from '../services/square-sync.service';

type RawBodyRequest = Request & { rawBody?: Buffer };

/**
 * Signature checks must run over the exact bytes Square sent. express.json()
 * with the `verify` hook in app.ts parks them on req.rawBody for this purpose.
 */
const getRawBody = (req: Request): Buffer | null => {
  const raw = (req as RawBodyRequest).rawBody;
  if (raw) return raw;
  if (Buffer.isBuffer(req.body)) return req.body;
  if (typeof req.body === 'string') return Buffer.from(req.body, 'utf8');
  return null;
};

interface SquareEvent {
  merchant_id?: string;
  type?: string;
  event_id?: string;
  created_at?: string;
  data?: {
    object?: { inventory_counts?: SquareInventoryCount[] };
    inventory_counts?: SquareInventoryCount[];
  };
}

/**
 * Square nests counts under `data.object.inventory_counts`; older deliveries
 * used `data.inventory_counts`. Accept both so a payload shape change degrades
 * to "no-op + log" rather than a crash.
 */
const extractInventoryCounts = (event: SquareEvent): SquareInventoryCount[] => {
  const nested = event.data?.object?.inventory_counts;
  if (Array.isArray(nested)) return nested;
  const direct = event.data?.inventory_counts;
  if (Array.isArray(direct)) return direct;
  return [];
};

export const handleSquareWebhook: RequestHandler = async (req: Request, res: Response) => {
  const config = getSquareConfig();
  const signatureHeader = req.headers['x-square-hmacsha256-signature'];
  const signature = typeof signatureHeader === 'string' ? signatureHeader : undefined;

  if (!config.webhookSignatureKey || !config.notificationUrl) {
    logger.error('Square webhook delivery received but webhook verification is not configured', {
      hasSignatureKey: Boolean(config.webhookSignatureKey),
      hasNotificationUrl: Boolean(config.notificationUrl),
    });
    // 5xx so Square retries once the configuration is in place.
    sendError(res, 'Square webhook verification is not configured', 500);
    return;
  }

  const rawBody = getRawBody(req);
  if (!rawBody) {
    sendBadRequest(res, 'Missing raw request body');
    return;
  }

  const isValid = verifySquareSignature({
    rawBody,
    signature,
    signatureKey: config.webhookSignatureKey,
    notificationUrl: config.notificationUrl,
  });

  if (!isValid) {
    logger.warn('Rejected Square webhook: signature mismatch', { eventType: 'unknown' });
    sendError(res, 'Invalid signature', 403);
    return;
  }

  let event: SquareEvent;
  try {
    event = JSON.parse(rawBody.toString('utf8')) as SquareEvent;
  } catch {
    sendBadRequest(res, 'Malformed JSON payload');
    return;
  }

  const { event_id: eventId, type } = event;
  if (!eventId || !type) {
    sendBadRequest(res, 'Missing event_id or type');
    return;
  }

  // --- Idempotency -------------------------------------------------------
  const where = { provider_eventId: { provider: 'square', eventId } };
  const existing = await prisma.webhookEvent.findUnique({ where });

  if (existing && (existing.status === 'PROCESSED' || existing.status === 'IGNORED')) {
    sendSuccess(res, { received: true, duplicate: true });
    return;
  }

  try {
    if (existing) {
      await prisma.webhookEvent.update({
        where,
        data: {
          status: 'PROCESSING',
          attempts: { increment: 1 },
          payload: event as unknown as Prisma.InputJsonValue,
        },
      });
    } else {
      await prisma.webhookEvent.create({
        data: {
          provider: 'square',
          eventId,
          type,
          payload: event as unknown as Prisma.InputJsonValue,
          status: 'PROCESSING',
        },
      });
    }
  } catch (error) {
    // A concurrent delivery of the same event won the claim; let it finish.
    if ((error as { code?: string }).code === 'P2002') {
      sendSuccess(res, { received: true, duplicate: true });
      return;
    }
    throw error;
  }

  // --- Dispatch ----------------------------------------------------------
  try {
    if (type !== 'inventory.count.updated') {
      await markWebhookEvent('square', eventId, 'IGNORED');
      logger.debug('Ignored Square webhook event type', { eventType: type });
      sendSuccess(res, { received: true, ignored: true });
      return;
    }

    const counts = extractInventoryCounts(event);
    const result = await syncLocalStockFromSquare(counts);

    await markWebhookEvent('square', eventId, 'PROCESSED');

    logger.info('Square POS inventory applied to local stock', {
      eventId,
      countsReceived: counts.length,
      applied: result.applied.length,
      unchanged: result.unchanged,
      unmapped: result.unmapped.length,
    });

    sendSuccess(res, { received: true, ...result });
  } catch (error) {
    const message = (error as Error).message;
    await markWebhookEvent('square', eventId, 'FAILED', message).catch(() => undefined);
    logger.error('Failed to process Square webhook', { eventId, eventType: type }, error as Error);
    // Non-2xx tells Square to redeliver; the ledger entry is marked FAILED so
    // the retry is allowed to run again.
    sendError(res, 'Failed to process Square webhook', 500);
  }
};
