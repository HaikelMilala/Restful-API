import * as paymentService from '../services/payment.service.js';
import { sendSuccess } from '../utils/response.js';

export async function createPayment(req, res) {
  const payment = await paymentService.createPayment(req.user, req.validated.body);
  return sendSuccess(res, { statusCode: 201, message: 'Pembayaran berhasil dicatat', data: payment });
}

export async function listPayments(req, res) {
  const { payments, meta } = await paymentService.listPayments(req.user, req.validated.query);
  return sendSuccess(res, { message: 'Daftar pembayaran berhasil diambil', data: payments, meta });
}

export async function getPayment(req, res) {
  const payment = await paymentService.getPayment(req.user, req.validated.params.id);
  return sendSuccess(res, { message: 'Pembayaran berhasil diambil', data: payment });
}

export async function refundPayment(req, res) {
  const payment = await paymentService.refundPayment(req.validated.params.id);
  return sendSuccess(res, { message: 'Pembayaran berhasil di-refund', data: payment });
}
