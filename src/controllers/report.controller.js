import * as reportService from '../services/report.service.js';
import { sendSuccess } from '../utils/response.js';

export async function revenue(req, res) {
  const data = await reportService.getRevenue(req.validated.query);
  return sendSuccess(res, { message: 'Laporan pendapatan berhasil diambil', data });
}

export async function topVehicles(req, res) {
  const data = await reportService.getTopVehicles(req.validated.query);
  return sendSuccess(res, { message: 'Laporan kendaraan terlaris berhasil diambil', data });
}
