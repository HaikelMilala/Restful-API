import { col, fn, literal, Op } from 'sequelize';
import { Payment, Rental, Vehicle } from '../models/index.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/app-error.js';
import { addDays, round2, todayString } from '../utils/date.js';

// Format tanggal MySQL dipilih dari peta tetap (bukan dari input user) -> aman dari SQL injection.
const GROUP_FORMATS = { day: '%Y-%m-%d', month: '%Y-%m' };

function assertRange(from, to) {
  if (from && to && from > to) {
    throw AppError.unprocessable('Rentang tanggal tidak valid', [
      { field: 'from', message: 'from tidak boleh setelah to' },
    ]);
  }
}

/**
 * Pendapatan = total pembayaran berstatus 'paid' (yang sudah di-refund tidak dihitung),
 * dikelompokkan per hari atau per bulan. Default: 30 hari terakhir.
 */
export async function getRevenue({ from, to, group_by }) {
  const end = to ?? todayString();
  const start = from ?? addDays(end, -30);
  assertRange(start, end);

  const rows = await Payment.findAll({
    attributes: [
      [fn('DATE_FORMAT', col('paid_at'), GROUP_FORMATS[group_by]), 'period'],
      [fn('SUM', col('amount')), 'revenue'],
      [fn('COUNT', col('id')), 'transactions'],
    ],
    where: {
      status: 'paid',
      paid_at: {
        [Op.gte]: new Date(`${start}T00:00:00${env.db.timezone}`),
        [Op.lte]: new Date(`${end}T23:59:59${env.db.timezone}`),
      },
    },
    group: [literal('period')],
    order: [[literal('period'), 'ASC']],
    raw: true,
  });

  const data = rows.map((r) => ({
    period: r.period,
    revenue: Number(r.revenue),
    transactions: Number(r.transactions),
  }));

  return {
    from: start,
    to: end,
    group_by,
    total_revenue: round2(data.reduce((sum, r) => sum + r.revenue, 0)),
    total_transactions: data.reduce((sum, r) => sum + r.transactions, 0),
    rows: data,
  };
}

/** Kendaraan terlaris = paling sering disewa (rental berstatus active/returned). */
export async function getTopVehicles({ from, to, limit }) {
  assertRange(from, to);

  const where = { status: { [Op.in]: ['active', 'returned'] } };
  if (from || to) {
    where.start_date = {
      ...(from && { [Op.gte]: from }),
      ...(to && { [Op.lte]: to }),
    };
  }

  const ranking = await Rental.findAll({
    attributes: [
      'vehicle_id',
      [fn('COUNT', col('id')), 'total_rentals'],
      [fn('SUM', col('total_price')), 'total_rental_value'],
    ],
    where,
    group: ['vehicle_id'],
    order: [[literal('total_rentals'), 'DESC'], [literal('total_rental_value'), 'DESC']],
    limit,
    raw: true,
  });

  const vehicles = await Vehicle.findAll({
    where: { id: ranking.map((r) => r.vehicle_id) },
    attributes: ['id', 'brand', 'model', 'plate_number'],
    include: [{ association: 'category', attributes: ['id', 'name'] }],
  });
  const vehicleById = new Map(vehicles.map((v) => [v.id, v]));

  return {
    from: from ?? null,
    to: to ?? null,
    rows: ranking.map((r, index) => ({
      rank: index + 1,
      vehicle: vehicleById.get(r.vehicle_id),
      total_rentals: Number(r.total_rentals),
      total_rental_value: Number(r.total_rental_value),
    })),
  };
}
