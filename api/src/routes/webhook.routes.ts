import { Router } from 'express';
import { handleSquareWebhook } from '../controllers/webhook.controller';

const router: Router = Router();

// Unauthenticated by design: Square cannot present a session or bearer token.
// Authenticity comes from the HMAC signature, which is verified per request.
router.post('/square', handleSquareWebhook);

export default router;
