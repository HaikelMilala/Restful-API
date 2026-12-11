import { Router } from 'express';
import * as paymentController from '../controllers/payment.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { authorize } from '../middlewares/authorize.js';
import { validate } from '../middlewares/validate.js';
import {
  createPaymentSchema,
  listPaymentsSchema,
  paymentIdSchema,
  updatePaymentSchema,
} from '../middlewares/validators/payment.validator.js';

const router = Router();

router.use(authenticate);

router.post('/', validate(createPaymentSchema), paymentController.createPayment);
router.get('/', validate(listPaymentsSchema), paymentController.listPayments);
router.get('/:id', validate(paymentIdSchema), paymentController.getPayment);
router.patch('/:id', authorize('admin'), validate(updatePaymentSchema), paymentController.refundPayment);

export default router;
