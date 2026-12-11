import { Router } from 'express';
import * as reportController from '../controllers/report.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { authorize } from '../middlewares/authorize.js';
import { validate } from '../middlewares/validate.js';
import { revenueSchema, topVehiclesSchema } from '../middlewares/validators/report.validator.js';

const router = Router();

router.use(authenticate, authorize('admin')); // semua laporan khusus admin

router.get('/revenue', validate(revenueSchema), reportController.revenue);
router.get('/top-vehicles', validate(topVehiclesSchema), reportController.topVehicles);

export default router;
