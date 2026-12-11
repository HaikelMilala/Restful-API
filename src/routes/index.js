import { Router } from 'express';
import authRoutes from './auth.routes.js';
import sessionRoutes from './session.routes.js';
import userRoutes from './user.routes.js';
import categoryRoutes from './category.routes.js';
import vehicleRoutes from './vehicle.routes.js';
import rentalRoutes from './rental.routes.js';
import rentalStatusRoutes from './rental-status.routes.js';
import paymentRoutes from './payment.routes.js';
import securityRoutes from './security.routes.js';
import reportRoutes from './report.routes.js';

const router = Router();

router.get('/health', (req, res) => {
  res.json({ success: true, message: 'API berjalan', data: { status: 'ok' } });
});

router.use('/auth', authRoutes); //            Modul 2
router.use('/auth', sessionRoutes); //         Modul 3
router.use('/users', userRoutes); //           Modul 4
router.use('/categories', categoryRoutes); //  Modul 5
router.use('/vehicles', vehicleRoutes); //     Modul 5
router.use('/rentals', rentalRoutes); //       Modul 6
router.use('/rentals', rentalStatusRoutes); // Modul 7
router.use('/payments', paymentRoutes); //     Modul 8
router.use('/security-logs', securityRoutes); // Modul 9
router.use('/reports', reportRoutes); //       Modul 10

export default router;
