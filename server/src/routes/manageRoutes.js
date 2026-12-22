import { Router } from 'express';
import * as manageController from '../controllers/manageController.js';

const router = Router();

router.get('/', manageController.getStatus);
router.delete('/', manageController.cancel);

export default router;
