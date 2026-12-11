import { Router } from 'express';
import * as vehicleController from '../controllers/vehicle.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { authorize } from '../middlewares/authorize.js';
import { validate } from '../middlewares/validate.js';
import {
  createVehicleSchema,
  listVehiclesSchema,
  updateVehicleSchema,
  vehicleIdSchema,
} from '../middlewares/validators/vehicle.validator.js';

const router = Router();

// Katalog boleh dilihat publik (tanpa login)
router.get('/', validate(listVehiclesSchema), vehicleController.listVehicles);
router.get('/:id', validate(vehicleIdSchema), vehicleController.getVehicle);

// Tulis data: khusus admin
router.post('/', authenticate, authorize('admin'), validate(createVehicleSchema), vehicleController.createVehicle);
router.patch('/:id', authenticate, authorize('admin'), validate(updateVehicleSchema), vehicleController.updateVehicle);
router.delete('/:id', authenticate, authorize('admin'), validate(vehicleIdSchema), vehicleController.deleteVehicle);

export default router;
