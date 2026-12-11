import { Router } from 'express';
import * as rentalController from '../controllers/rental.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { validate } from '../middlewares/validate.js';
import {
  availabilitySchema,
  createRentalSchema,
  listRentalsSchema,
  rentalIdSchema,
} from '../middlewares/validators/rental.validator.js';

const router = Router();

router.use(authenticate);

// '/availability' WAJIB sebelum '/:id', kalau tidak "availability" dianggap sebagai id
router.get('/availability', validate(availabilitySchema), rentalController.checkAvailability);
router.post('/', validate(createRentalSchema), rentalController.createRental);
router.get('/', validate(listRentalsSchema), rentalController.listRentals);
router.get('/:id', validate(rentalIdSchema), rentalController.getRental);

export default router;
