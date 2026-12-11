import * as rentalStatusService from '../services/rental-status.service.js';
import { sendSuccess } from '../utils/response.js';

const MESSAGES = {
  active: 'Rental diaktifkan, kendaraan sudah diserahkan',
  cancelled: 'Rental dibatalkan',
  returned: 'Kendaraan dikembalikan',
};

export async function changeStatus(req, res) {
  const { id } = req.validated.params;
  const { status } = req.validated.body;
  const rental = await rentalStatusService.changeStatus(req.user, id, status);
  return sendSuccess(res, { message: MESSAGES[status], data: rental });
}
