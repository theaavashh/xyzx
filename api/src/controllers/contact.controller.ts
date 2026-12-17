import type { Request, RequestHandler, Response } from 'express';
import { contactRepository } from '../repositories/contact.repository';
import {
  asyncHandler,
  sendBadRequest,
  sendCreated,
  sendNotFound,
  sendSuccess,
} from '../utils';

const TURNSTILE_VERIFY_URL =
  'https://challenges.cloudflare.com/turnstile/v0/siteverify';

async function verifyTurnstileToken(token: string, remoteIp?: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true; // not configured => don't block

  if (!token) return false;

  const formData = new URLSearchParams();
  formData.append('secret', secret);
  formData.append('response', token);
  if (remoteIp) formData.append('remoteip', remoteIp);

  const verifyRes = await fetch(TURNSTILE_VERIFY_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: formData.toString(),
  });

  const outcome = (await verifyRes.json()) as { success?: boolean };
  return outcome?.success === true;
}

export const submitContact: RequestHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const { name, email, subject, message, turnstileToken } = req.body;

    const forwardedFor = req.headers['x-forwarded-for'];
    const ip = typeof forwardedFor === 'string' ? forwardedFor.split(',')[0]?.trim() : req.ip;
    const turnstileOk = await verifyTurnstileToken(
      typeof turnstileToken === 'string' ? turnstileToken : '',
      ip
    );
    if (!turnstileOk) {
      sendBadRequest(res, 'Security verification failed. Please try again.');
      return;
    }

    const submission = await contactRepository.create({
      name,
      email,
      subject,
      message,
    });

    sendCreated(res, submission, 'Contact message submitted successfully');
  },
);

export const getSubmissions: RequestHandler = asyncHandler(
  async (_req: Request, res: Response) => {
    const submissions = await contactRepository.findAll(true);
    sendSuccess(res, submissions);
  },
);

export const getSubmission: RequestHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const id = req.params.id as string;

    if (!id) {
      sendBadRequest(res, 'Submission ID is required');
      return;
    }

    const submission = await contactRepository.findById(id);

    if (!submission) {
      sendNotFound(res, 'Contact submission not found');
      return;
    }

    sendSuccess(res, submission);
  },
);

export const deleteSubmission: RequestHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const id = req.params.id as string;

    if (!id) {
      sendBadRequest(res, 'Submission ID is required');
      return;
    }

    const submission = await contactRepository.findById(id);

    if (!submission) {
      sendNotFound(res, 'Contact submission not found');
      return;
    }

    await contactRepository.deleteSubmission(id);
    sendSuccess(res, null, 'Contact submission deleted successfully');
  },
);

export const markAsRead: RequestHandler = asyncHandler(
  async (req: Request, res: Response) => {
    const id = req.params.id as string;

    if (!id) {
      sendBadRequest(res, 'Submission ID is required');
      return;
    }

    const submission = await contactRepository.findById(id);

    if (!submission) {
      sendNotFound(res, 'Contact submission not found');
      return;
    }

    const updated = await contactRepository.markAsRead(id);
    sendSuccess(res, updated, 'Contact submission marked as read');
  },
);
