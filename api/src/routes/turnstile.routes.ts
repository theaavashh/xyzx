import { Router } from 'express';
import { verifyTurnstile } from '../controllers/turnstile.controller';

const router: Router = Router();

router.post('/verify', verifyTurnstile);

export default router;
