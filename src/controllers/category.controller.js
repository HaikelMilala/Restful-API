import * as categoryService from '../services/category.service.js';
import { sendNoContent, sendSuccess } from '../utils/response.js';

export async function listCategories(req, res) {
  const categories = await categoryService.listCategories();
  return sendSuccess(res, { message: 'Daftar kategori berhasil diambil', data: categories });
}

export async function getCategory(req, res) {
  const category = await categoryService.getCategory(req.validated.params.id);
  return sendSuccess(res, { message: 'Kategori berhasil diambil', data: category });
}

export async function createCategory(req, res) {
  const category = await categoryService.createCategory(req.validated.body);
  return sendSuccess(res, { statusCode: 201, message: 'Kategori berhasil dibuat', data: category });
}

export async function updateCategory(req, res) {
  const category = await categoryService.updateCategory(req.validated.params.id, req.validated.body);
  return sendSuccess(res, { message: 'Kategori berhasil diperbarui', data: category });
}

export async function deleteCategory(req, res) {
  await categoryService.deleteCategory(req.validated.params.id);
  return sendNoContent(res);
}
