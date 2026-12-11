import * as rentalService from '../services/rental.service.js';
import { sendSuccess } from '../utils/response.js';

export async function checkAvailability(req, res) {
  const result = await rentalService.checkAvailability(req.validated.query);
  return sendSuccess(res, { message: 'Pengecekan ketersediaan berhasil', data: result });
}

export async function createRental(req, res) {
  const rental = await rentalService.createRental(req.user, req.validated.body);
  return sendSuccess(res, { statusCode: 201, message: 'Rental berhasil dibuat', data: rental });
}

export async function listRentals(req, res) {
  const { rentals, meta } = await rentalService.listRentals(req.user, req.validated.query);
  return sendSuccess(res, { message: 'Daftar rental berhasil diambil', data: rentals, meta });
}

export async function getRental(req, res) {
  const rental = await rentalService.getRentalForActor(req.user, req.validated.params.id);
  return sendSuccess(res, { message: 'Rental berhasil diambil', data: rental });
}
