import { Router } from 'express';
import { authenticateToken, requireAdmin } from '../middlewares/auth';
import { validate } from '../middlewares/validation';
import { brandHeroUpsertSchema } from '../dto/brand-hero.dto';
import {
  getBrandHero,
  getActiveBrandHero,
  upsertBrandHero,
} from '../controllers/brand-hero.controller';

const router: Router = Router();

router.get('/active', getActiveBrandHero);
router.get('/', authenticateToken, requireAdmin, getBrandHero);
router.put('/', authenticateToken, requireAdmin, validate(brandHeroUpsertSchema), upsertBrandHero);

export default router;
