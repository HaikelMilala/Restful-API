import { Payment, Rental, sequelize } from '../models/index.js';
import { AppError } from '../utils/app-error.js';
import { round2 } from '../utils/date.js';
import { buildMeta, getOffset, parseSort } from '../utils/pagination.js';

const SORT_FIELDS = ['id', 'created_at', 'paid_at', 'amount'];

/** Total yang sudah dibayar (status 'paid') untuk satu rental. */
export async function getPaidTotal(rentalId, transaction) {
  const sum = await Payment.sum('amount', { where: { rental_id: rentalId, status: 'paid' }, transaction });
  return Number(sum) || 0;
}

/** Sisa yang harus dibayar = harga sewa + denda - yang sudah dibayar. */
export function getAmountDue(rental, paidTotal) {
  return round2(rental.total_price + rental.late_fee - paidTotal);
}

const rentalInclude = (actor) => ({
  association: 'rental',
  attributes: ['id', 'user_id', 'vehicle_id', 'status', 'total_price', 'late_fee'],
  // IDOR guard: customer hanya melihat pembayaran dari rental miliknya
  required: actor.role !== 'admin',
  ...(actor.role !== 'admin' && { where: { user_id: actor.id } }),
});

/**
 * Catat pembayaran (simulasi: langsung berstatus 'paid', tanpa payment gateway).
 * Nominal dari client hanya DIVALIDASI terhadap angka server, lalu yang disimpan angka server.
 */
export async function createPayment(actor, { rental_id, method, amount }) {
  const paymentId = await sequelize.transaction(async (t) => {
    // Kunci baris rental supaya dua pembayaran bersamaan tidak lolos dobel.
    const rental = await Rental.findByPk(rental_id, { transaction: t, lock: t.LOCK.UPDATE });
    if (!rental || (actor.role !== 'admin' && rental.user_id !== actor.id)) {
      throw AppError.notFound('Rental tidak ditemukan');
    }
    if (rental.status === 'cancelled') {
      throw AppError.conflict('Rental sudah dibatalkan, tidak bisa dibayar');
    }

    const due = getAmountDue(rental, await getPaidTotal(rental.id, t));
    if (due <= 0) throw AppError.conflict('Rental ini sudah lunas');

    if (Math.round(amount * 100) !== Math.round(due * 100)) {
      throw AppError.unprocessable('Nominal pembayaran tidak sesuai', [
        { field: 'amount', message: `Nominal harus tepat ${due}` },
      ]);
    }

    const payment = await Payment.create(
      { rental_id: rental.id, amount: due, method, status: 'paid', paid_at: new Date() },
      { transaction: t },
    );
    return payment.id;
  });

  return getPayment(actor, paymentId);
}

export async function listPayments(actor, { page, limit, rental_id, status, sort }) {
  const where = {};
  if (rental_id) where.rental_id = rental_id;
  if (status) where.status = status;

  const { rows, count } = await Payment.findAndCountAll({
    where,
    include: [rentalInclude(actor)],
    order: parseSort(sort, SORT_FIELDS),
    limit,
    offset: getOffset(page, limit),
    distinct: true,
  });
  return { payments: rows, meta: buildMeta({ page, limit, total: count }) };
}

export async function getPayment(actor, id) {
  const payment = await Payment.findByPk(id, { include: [rentalInclude(actor)] });
  if (!payment) throw AppError.notFound('Pembayaran tidak ditemukan'); // 404 juga untuk punya orang lain (anti-IDOR)
  return payment;
}

/** Refund oleh admin. Hanya boleh kalau rental belum berjalan (pending) atau sudah dibatalkan. */
export async function refundPayment(id) {
  await sequelize.transaction(async (t) => {
    const payment = await Payment.findByPk(id, { transaction: t, lock: t.LOCK.UPDATE });
    if (!payment) throw AppError.notFound('Pembayaran tidak ditemukan');
    if (payment.status !== 'paid') throw AppError.conflict('Hanya pembayaran berstatus paid yang bisa di-refund');

    const rental = await Rental.findByPk(payment.rental_id, { transaction: t });
    if (!['pending', 'cancelled'].includes(rental.status)) {
      throw AppError.conflict(`Refund tidak bisa dilakukan untuk rental berstatus ${rental.status}`);
    }
    await payment.update({ status: 'refunded' }, { transaction: t });
  });

  return Payment.findByPk(id, { include: [{ association: 'rental', attributes: ['id', 'user_id', 'status'] }] });
}
