import { Router } from 'express';
import * as userController from '../controllers/user.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { authorize } from '../middlewares/authorize.js';
import { validate } from '../middlewares/validate.js';
import {
  changePasswordSchema,
  createUserSchema,
  listUsersSchema,
  updateMeSchema,
  updateUserSchema,
  userIdSchema,
} from '../middlewares/validators/user.validator.js';

const router = Router();

router.use(authenticate); // semua endpoint /users wajib login

// ----- Profil sendiri (customer & admin). WAJIB didefinisikan sebelum '/:id' -----
router.get('/me', userController.getMe);
router.patch('/me', validate(updateMeSchema), userController.updateMe);
router.patch('/me/password', validate(changePasswordSchema), userController.changeMyPassword);

// ----- CRUD user (khusus admin) -----
router.get('/', authorize('admin'), validate(listUsersSchema), userController.listUsers);
router.post('/', authorize('admin'), validate(createUserSchema), userController.createUser);
router.get('/:id', authorize('admin'), validate(userIdSchema), userController.getUser);
router.patch('/:id', authorize('admin'), validate(updateUserSchema), userController.updateUser);
router.delete('/:id', authorize('admin'), validate(userIdSchema), userController.deleteUser);

export default router;
