import { Op } from 'sequelize';
import { Rental, Vehicle, sequelize } from '../models/index.js';
import { AppError } from '../utils/app-error.js';
import { inclusiveDays, round2, todayString } from '../utils/date.js';
import { buildMeta, getOffset, parseSort } from '../utils/pagination.js';

export const MAX_RENTAL_DAYS = 30;
const SORT_FIELDS = ['id', 'created_at', 'start_date', 'end_date', 'total_price'];

const vehicleInclude = {
  association: 'vehicle',
  attributes: ['id', 'brand', 'model', 'plate_number', 'price_per_day', 'status'],
  include: [{ association: 'category', attributes: ['id', 'name'] }],
};
const userInclude = { association: 'user', attributes: ['id', 'name', 'email'] };

export const rentalIncludes = (actor, { withPayments = false } = {}) => [
  vehicleInclude,
  ...(actor.role === 'admin' ? [userInclude] : []),
  ...(withPayments
    ? [{ association: 'payments', attributes: ['id', 'amount', 'method', 'status', 'paid_at'] }]
    : []),
];

/** Tanggal harus masuk akal. Dipanggil di server, tidak percaya validasi client. */
function assertValidDateRange(startDate, endDate) {
  const errors = [];

  if (startDate < todayString()) {
    errors.push({ field: 'start_date', message: 'start_date tidak boleh di masa lalu' });
  }
  if (endDate < startDate) {
    errors.push({ field: 'end_date', message: 'end_date tidak boleh sebelum start_date' });
  } else if (inclusiveDays(startDate, endDate) > MAX_RENTAL_DAYS) {
    errors.push({ field: 'end_date', message: `Durasi sewa maksimal ${MAX_RENTAL_DAYS} hari` });
  }

  if (errors.length > 0) throw AppError.unprocessable('Rentang tanggal tidak valid', errors);
}

/**
 * Dua rentang tanggal bentrok kalau: mulai_lama <= selesai_baru DAN selesai_lama >= mulai_baru.
 * Hanya rental pending/active yang memblokir jadwal (returned/cancelled sudah selesai).
 */
function findConflictingRental(vehicleId, startDate, endDate, transaction) {
  return Rental.findOne({
    where: {
      vehicle_id: vehicleId,
      status: { [Op.in]: ['pending', 'active'] },
      start_date: { [Op.lte]: endDate },
      end_date: { [Op.gte]: startDate },
    },
    transaction,
  });
}

/** Harga dihitung di server: harga per hari x jumlah hari (kedua ujung dihitung). */
function calculateTotal(pricePerDay, startDate, endDate) {
  const days = inclusiveDays(startDate, endDate);
  return { days, total: round2(pricePerDay * days) };
}

export async function checkAvailability({ vehicle_id, start_date, end_date }) {
  assertValidDateRange(start_date, end_date);

  const vehicle = await Vehicle.findByPk(vehicle_id);
  if (!vehicle) throw AppError.notFound('Kendaraan tidak ditemukan');

  const { days, total } = calculateTotal(vehicle.price_per_day, start_date, end_date);
  const result = {
    vehicle_id: vehicle.id,
    start_date,
    end_date,
    total_days: days,
    price_per_day: vehicle.price_per_day,
    estimated_total_price: total,
    available: true,
    reason: null,
  };

  if (vehicle.status === 'maintenance') {
    return { ...result, available: false, reason: 'Kendaraan sedang maintenance' };
  }
  const conflict = await findConflictingRental(vehicle.id, start_date, end_date);
  if (conflict) {
    return { ...result, available: false, reason: 'Kendaraan sudah dipesan pada rentang tanggal tersebut' };
  }
  return result;
}

export async function createRental(actor, { vehicle_id, start_date, end_date }) {
  assertValidDateRange(start_date, end_date);

  const rentalId = await sequelize.transaction(async (t) => {
    // Kunci baris kendaraan (SELECT ... FOR UPDATE). Dua orang yang memesan kendaraan yang sama
    // di waktu bersamaan jadi antre satu per satu -> tidak mungkin lolos double booking.
    const vehicle = await Vehicle.findByPk(vehicle_id, { transaction: t, lock: t.LOCK.UPDATE });
    if (!vehicle) throw AppError.notFound('Kendaraan tidak ditemukan');
    if (vehicle.status === 'maintenance') throw AppError.conflict('Kendaraan sedang maintenance');

    const conflict = await findConflictingRental(vehicle.id, start_date, end_date, t);
    if (conflict) throw AppError.conflict('Kendaraan sudah dipesan pada rentang tanggal tersebut');

    const { total } = calculateTotal(vehicle.price_per_day, start_date, end_date);

    const rental = await Rental.create(
      {
        user_id: actor.id, // dari token, BUKAN dari body
        vehicle_id: vehicle.id,
        start_date,
        end_date,
        total_price: total, // dihitung server, BUKAN dari body
        late_fee: 0,
        status: 'pending',
      },
      { transaction: t },
    );
    return rental.id;
  });

  return getRentalForActor(actor, rentalId);
}

export async function listRentals(actor, { page, limit, status, vehicle_id, user_id, sort }) {
  const where = {};
  if (status) where.status = status;
  if (vehicle_id) where.vehicle_id = vehicle_id;

  // IDOR guard: customer SELALU dipaksa ke data miliknya sendiri, filter user_id dari client diabaikan.
  if (actor.role === 'admin') {
    if (user_id) where.user_id = user_id;
  } else {
    where.user_id = actor.id;
  }

  const { rows, count } = await Rental.findAndCountAll({
    where,
    include: rentalIncludes(actor),
    order: parseSort(sort, SORT_FIELDS),
    limit,
    offset: getOffset(page, limit),
    distinct: true,
  });

  return { rentals: rows, meta: buildMeta({ page, limit, total: count }) };
}

/**
 * Ambil satu rental dengan pengecekan kepemilikan.
 * SECURITY (anti-IDOR): kalau customer meminta rental milik orang lain, balasannya 404 (bukan 403),
 * supaya penyerang tidak bisa menebak id mana yang ada.
 */
export async function getRentalForActor(actor, id) {
  const where = { id };
  if (actor.role !== 'admin') where.user_id = actor.id;

  const rental = await Rental.findOne({ where, include: rentalIncludes(actor, { withPayments: true }) });
  if (!rental) throw AppError.notFound('Rental tidak ditemukan');
  return rental;
}
