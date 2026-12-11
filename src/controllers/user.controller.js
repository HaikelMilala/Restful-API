import * as userService from '../services/user.service.js';
import { getRequestContext } from '../utils/request-context.js';
import { sendNoContent, sendSuccess } from '../utils/response.js';

// ----- Profil sendiri -----
export async function getMe(req, res) {
  return sendSuccess(res, { message: 'Profil berhasil diambil', data: req.user });
}

export async function updateMe(req, res) {
  const user = await userService.updateProfile(req.user, req.validated.body);
  return sendSuccess(res, { message: 'Profil berhasil diperbarui', data: user });
}

export async function changeMyPassword(req, res) {
  await userService.changePassword(req.user, req.validated.body, getRequestContext(req));
  return sendSuccess(res, { message: 'Password berhasil diubah. Silakan login ulang.' });
}

// ----- Admin -----
export async function listUsers(req, res) {
  const { users, meta } = await userService.listUsers(req.validated.query);
  return sendSuccess(res, { message: 'Daftar user berhasil diambil', data: users, meta });
}

export async function getUser(req, res) {
  const user = await userService.getUser(req.validated.params.id);
  return sendSuccess(res, { message: 'User berhasil diambil', data: user });
}

export async function createUser(req, res) {
  const user = await userService.createUser(req.validated.body);
  return sendSuccess(res, { statusCode: 201, message: 'User berhasil dibuat', data: user });
}

export async function updateUser(req, res) {
  const user = await userService.updateUser(req.user, req.validated.params.id, req.validated.body);
  return sendSuccess(res, { message: 'User berhasil diperbarui', data: user });
}

export async function deleteUser(req, res) {
  await userService.deleteUser(req.user, req.validated.params.id);
  return sendNoContent(res);
}
