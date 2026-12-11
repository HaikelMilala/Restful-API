import { Payment, Rental, Vehicle, sequelize } from '../models/index.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/app-error.js';
import { diffDays, inclusiveDays, round2, todayString } from '../utils/date.js';
import { getPaidTotal } from './payment.service.js';
import { getRentalForActor } from './rental.service.js';

/**
 * State machine status rental. Format: dari -> ke -> role yang boleh.
 *
 *   pending --(admin)-------------> active      (kendaraan diambil, wajib sudah lunas)
 *   pending --(customer/admin)----> cancelled   (pembayaran otomatis di-refund)
 *   active  --(admin)-------------> returned    (kendaraan dikembalikan, denda dihitung)
 *
 * returned dan cancelled adalah status akhir, tidak bisa berubah lagi.
 */
const TRANSITIONS = {
  pending: { active: ['admin'], cancelled: ['admin', 'customer'] },
  active: { returned: ['admin'] },
};

export async function changeStatus(actor, id, newStatus) {
  const result = await sequelize.transaction(async (t) => {
    const rental = await Rental.findByPk(id, { transaction: t, lock: t.LOCK.UPDATE });

    // Anti-IDOR: customer yang menyentuh rental orang lain -> 404
    if (!rental || (actor.role !== 'admin' && rental.user_id !== actor.id)) {
      throw AppError.notFound('Rental tidak ditemukan');
    }

    const allowedRoles = TRANSITIONS[rental.status]?.[newStatus];
    if (!allowedRoles) {
      throw AppError.conflict(`Status rental tidak bisa diubah dari ${rental.status} ke ${newStatus}`);
    }
    if (!allowedRoles.includes(actor.role)) {
      throw AppError.forbidden(`Hanya ${allowedRoles.join('/')} yang boleh mengubah status ke ${newStatus}`);
    }

    if (newStatus === 'active') return activate(rental, t);
    if (newStatus === 'cancelled') return cancel(rental, t);
    return giveBack(rental, t);
  });

  const rental = await getRentalForActor(actor, id);
  const data = rental.toJSON();
  if (result.lateDays !== undefined) data.late_days = result.lateDays;
  return data;
}

async function activate(rental, t) {
  const vehicle = await Vehicle.findByPk(rental.vehicle_id, { transaction: t, lock: t.LOCK.UPDATE });
  if (vehicle.status !== 'available') {
    throw AppError.conflict(`Kendaraan tidak bisa diserahkan (status kendaraan: ${vehicle.status})`);
  }

  const paid = await getPaidTotal(rental.id, t);
  if (round2(paid) < rental.total_price) {
    throw AppError.conflict('Pembayaran belum lunas, rental belum bisa diaktifkan');
  }

  await vehicle.update({ status: 'rented' }, { transaction: t });
  await rental.update({ status: 'active' }, { transaction: t });
  return {};
}

async function cancel(rental, t) {
  // Uang yang sudah masuk dikembalikan (ditandai refunded)
  await Payment.update(
    { status: 'refunded' },
    { where: { rental_id: rental.id, status: 'paid' }, transaction: t },
  );
  await rental.update({ status: 'cancelled' }, { transaction: t });
  return {};
}

/**
 * Pengembalian + denda keterlambatan. Semua dihitung di server:
 *   hari telat = hari ini - end_date (minimal 0)
 *   tarif harian = total_price / jumlah hari sewa  (diturunkan dari harga yang SUDAH disepakati,
 *                  jadi kalau harga kendaraan naik belakangan, denda tidak ikut berubah)
 *   denda = hari telat x tarif harian x LATE_FEE_MULTIPLIER
 */
async function giveBack(rental, t) {
  const lateDays = Math.max(0, diffDays(rental.end_date, todayString()));
  const dailyRate = rental.total_price / inclusiveDays(rental.start_date, rental.end_date);
  const lateFee = round2(lateDays * dailyRate * env.rental.lateFeeMultiplier);

  const vehicle = await Vehicle.findByPk(rental.vehicle_id, { transaction: t, lock: t.LOCK.UPDATE });
  if (vehicle.status === 'rented') await vehicle.update({ status: 'available' }, { transaction: t });

  await rental.update({ status: 'returned', returned_at: new Date(), late_fee: lateFee }, { transaction: t });
  return { lateDays };
}
