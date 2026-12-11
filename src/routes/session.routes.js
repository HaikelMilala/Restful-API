import { Router } from 'express';
import * as sessionController from '../controllers/session.controller.js';
import { authenticate } from '../middlewares/authenticate.js';

const router = Router();

router.post('/refresh', sessionController.refresh);
router.post('/logout', sessionController.logout);
router.post('/logout-all', authenticate, sessionController.logoutAll);

export default router;
