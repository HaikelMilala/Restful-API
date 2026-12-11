import { Router } from 'express';
import * as categoryController from '../controllers/category.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { authorize } from '../middlewares/authorize.js';
import { validate } from '../middlewares/validate.js';
import {
  categoryIdSchema,
  createCategorySchema,
  updateCategorySchema,
} from '../middlewares/validators/vehicle.validator.js';

const router = Router();

// Katalog boleh dilihat publik (tanpa login)
router.get('/', categoryController.listCategories);
router.get('/:id', validate(categoryIdSchema), categoryController.getCategory);

// Tulis data: khusus admin
router.post('/', authenticate, authorize('admin'), validate(createCategorySchema), categoryController.createCategory);
router.patch('/:id', authenticate, authorize('admin'), validate(updateCategorySchema), categoryController.updateCategory);
router.delete('/:id', authenticate, authorize('admin'), validate(categoryIdSchema), categoryController.deleteCategory);

export default router;
