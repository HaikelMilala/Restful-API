import { Router } from 'express';
import * as securityController from '../controllers/security.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { authorize } from '../middlewares/authorize.js';
import { validate } from '../middlewares/validate.js';
import { listSecurityLogsSchema } from '../middlewares/validators/security.validator.js';

const router = Router();

// Log keamanan sensitif -> khusus admin
router.get('/', authenticate, authorize('admin'), validate(listSecurityLogsSchema), securityController.listSecurityLogs);

export default router;
