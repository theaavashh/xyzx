import { Router } from 'express';
import { getSquareStatus, syncCatalog } from '../controllers/square.controller';

const router: Router = Router();

router.get('/status', getSquareStatus);
router.post('/catalog/sync', syncCatalog);

export default router;
