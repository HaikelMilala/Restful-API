import { Router } from 'express';
import * as rentalStatusController from '../controllers/rental-status.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { validate } from '../middlewares/validate.js';
import { changeStatusSchema } from '../middlewares/validators/rental.validator.js';

const router = Router();

// Izin per-transisi (siapa boleh ke status apa) dicek di service, bukan di route.
router.patch('/:id/status', authenticate, validate(changeStatusSchema), rentalStatusController.changeStatus);

export default router;
