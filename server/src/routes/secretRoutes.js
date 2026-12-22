import { Router } from 'express';
import * as secretController from '../controllers/secretController.js';

const router = Router();

router.post('/', secretController.create);

export default router;