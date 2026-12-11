import { Op } from 'sequelize';
import { Category, Rental, Vehicle } from '../models/index.js';
import { AppError } from '../utils/app-error.js';
import { todayString } from '../utils/date.js';
import { buildMeta, getOffset, parseSort } from '../utils/pagination.js';

const SORT_FIELDS = ['id', 'brand', 'model', 'year', 'price_per_day', 'created_at'];

const withCategory = { association: 'category', attributes: ['id', 'name'] };

export async function listVehicles(filters) {
  const { page, limit, category, category_id, status, brand, q, min_price, max_price, sort } = filters;

  const where = {};
  if (status) where.status = status;
  if (category_id) where.category_id = category_id;
  if (brand) where.brand = { [Op.like]: `%${brand}%` };
  if (q) {
    where[Op.or] = [
      { brand: { [Op.like]: `%${q}%` } },
      { model: { [Op.like]: `%${q}%` } },
      { plate_number: { [Op.like]: `%${q}%` } },
    ];
  }
  if (min_price !== undefined || max_price !== undefined) {
    where.price_per_day = {
      ...(min_price !== undefined && { [Op.gte]: min_price }),
      ...(max_price !== undefined && { [Op.lte]: max_price }),
    };
  }

  // ?category=mobil -> filter lewat nama kategori (join). Nilai tetap lewat parameter, aman dari SQL injection.
  const include = [category ? { ...withCategory, required: true, where: { name: category } } : withCategory];

  const { rows, count } = await Vehicle.findAndCountAll({
    where,
    include,
    order: parseSort(sort, SORT_FIELDS, ['id', 'ASC']),
    limit,
    offset: getOffset(page, limit),
    distinct: true,
  });

  return { vehicles: rows, meta: buildMeta({ page, limit, total: count }) };
}

export async function getVehicle(id) {
  const vehicle = await Vehicle.findByPk(id, { include: [withCategory] });
  if (!vehicle) throw AppError.notFound('Kendaraan tidak ditemukan');
  return vehicle;
}

async function assertCategoryExists(categoryId) {
  const category = await Category.findByPk(categoryId);
  if (!category) {
    throw AppError.unprocessable('Validasi gagal', [
      { field: 'category_id', message: 'Kategori tidak ditemukan' },
    ]);
  }
}

export async function createVehicle(data) {
  await assertCategoryExists(data.category_id);
  const vehicle = await Vehicle.create(data);
  return getVehicle(vehicle.id);
}

export async function updateVehicle(id, data) {
  const vehicle = await getVehicle(id);
  if (data.category_id) await assertCategoryExists(data.category_id);

  if (data.status && data.status !== vehicle.status) {
    if (vehicle.status === 'rented') {
      throw AppError.conflict('Kendaraan sedang disewa, status tidak bisa diubah manual');
    }
    if (data.status === 'maintenance') {
      // Jangan masukkan ke maintenance kalau masih punya jadwal sewa yang berjalan/akan datang
      const upcoming = await Rental.count({
        where: {
          vehicle_id: id,
          status: { [Op.in]: ['pending', 'active'] },
          end_date: { [Op.gte]: todayString() },
        },
      });
      if (upcoming > 0) {
        throw AppError.conflict('Kendaraan masih punya jadwal sewa (pending/active), tidak bisa maintenance');
      }
    }
  }

  // Catatan: mengubah price_per_day TIDAK memengaruhi rental lama (total_price sudah tersimpan).
  await vehicle.update(data);
  return getVehicle(id);
}

export async function deleteVehicle(id) {
  const vehicle = await getVehicle(id);
  // Punya riwayat rental -> FK RESTRICT -> error handler membalas 409
  await vehicle.destroy();
}
