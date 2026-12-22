import { Router } from 'express';
import * as manageController from '../controllers/manageController.js';

const router = Router();

router.get('/:token', manageController.getStatus);
router.delete('/:token', manageController.cancel);

export default router;
