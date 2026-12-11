import { Category } from '../models/index.js';
import { AppError } from '../utils/app-error.js';

export async function listCategories() {
  return Category.findAll({ order: [['name', 'ASC']] });
}

export async function getCategory(id) {
  const category = await Category.findByPk(id);
  if (!category) throw AppError.notFound('Kategori tidak ditemukan');
  return category;
}

export async function createCategory({ name }) {
  return Category.create({ name });
}

export async function updateCategory(id, { name }) {
  const category = await getCategory(id);
  return category.update({ name });
}

export async function deleteCategory(id) {
  const category = await getCategory(id);
  // Masih dipakai kendaraan -> FK RESTRICT -> error handler membalas 409
  await category.destroy();
}
