import { Router } from 'express';
import { authenticateToken, requireAdmin } from '../middlewares/auth';
import { validate } from '../middlewares/validation';
import { categoryCardCreateSchema, categoryCardUpdateSchema, categoryCardReorderSchema } from '../dto/category-card.dto';
import {
  getAllCategoryCards,
  getActiveCategoryCards,
  getCategoryCardById,
  createCategoryCard,
  updateCategoryCard,
  deleteCategoryCard,
  toggleCategoryCardStatus,
  reorderCategoryCards,
} from '../controllers/category-card.controller';

const router: Router = Router();

router.get('/active', getActiveCategoryCards);
router.get('/', authenticateToken, requireAdmin, getAllCategoryCards);
router.get('/:id', authenticateToken, requireAdmin, getCategoryCardById);
router.post('/', authenticateToken, requireAdmin, validate(categoryCardCreateSchema), createCategoryCard);
router.put('/:id', authenticateToken, requireAdmin, validate(categoryCardUpdateSchema), updateCategoryCard);
router.delete('/:id', authenticateToken, requireAdmin, deleteCategoryCard);
router.patch('/:id/toggle', authenticateToken, requireAdmin, toggleCategoryCardStatus);
router.patch('/reorder', authenticateToken, requireAdmin, validate(categoryCardReorderSchema), reorderCategoryCards);

export default router;
