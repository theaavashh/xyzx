import type { Request, RequestHandler, Response } from 'express';
import { asyncHandler, sendBadRequest, sendSuccess } from '../utils';

const TURNSTILE_VERIFY_URL =
  'https://challenges.cloudflare.com/turnstile/v0/siteverify';

export const verifyTurnstile: RequestHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const token = typeof req.body?.token === 'string' ? req.body.token : '';

    if (!token) {
      sendBadRequest(res, 'Missing Turnstile token.');
      return;
    }

    const secret = process.env.TURNSTILE_SECRET_KEY;
    if (!secret) {
      res.status(500).json({
        success: false,
        message: 'Turnstile secret key is not configured.',
      });
      return;
    }

    const formData = new URLSearchParams();
    formData.append('secret', secret);
    formData.append('response', token);

    const forwardedFor = req.headers['x-forwarded-for'];
    const ip =
      typeof forwardedFor === 'string'
        ? forwardedFor.split(',')[0]?.trim()
        : req.ip;
    if (ip) formData.append('remoteip', ip);

    const verifyRes = await fetch(TURNSTILE_VERIFY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: formData.toString(),
    });

    const outcome = (await verifyRes.json()) as {
      success?: boolean;
      'error-codes'?: string[];
    };

    if (!outcome?.success) {
      res.status(400).json({
        success: false,
        message: 'Turnstile verification failed.',
        errors: outcome?.['error-codes'] ?? [],
      });
      return;
    }

    sendSuccess(res, { verified: true }, 'Turnstile verification successful.');
  }
);
