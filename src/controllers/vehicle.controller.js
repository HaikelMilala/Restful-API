import * as vehicleService from '../services/vehicle.service.js';
import { sendNoContent, sendSuccess } from '../utils/response.js';

export async function listVehicles(req, res) {
  const { vehicles, meta } = await vehicleService.listVehicles(req.validated.query);
  return sendSuccess(res, { message: 'Daftar kendaraan berhasil diambil', data: vehicles, meta });
}

export async function getVehicle(req, res) {
  const vehicle = await vehicleService.getVehicle(req.validated.params.id);
  return sendSuccess(res, { message: 'Kendaraan berhasil diambil', data: vehicle });
}

export async function createVehicle(req, res) {
  const vehicle = await vehicleService.createVehicle(req.validated.body);
  return sendSuccess(res, { statusCode: 201, message: 'Kendaraan berhasil dibuat', data: vehicle });
}

export async function updateVehicle(req, res) {
  const vehicle = await vehicleService.updateVehicle(req.validated.params.id, req.validated.body);
  return sendSuccess(res, { message: 'Kendaraan berhasil diperbarui', data: vehicle });
}

export async function deleteVehicle(req, res) {
  await vehicleService.deleteVehicle(req.validated.params.id);
  return sendNoContent(res);
}
