import { Router } from 'express';
import * as secretController from '../controllers/secretController.js';

const router = Router();

router.post('/', secretController.create);
router.get('/:id', secretController.getStatus);
router.post('/:id/open', secretController.open);

export default router;