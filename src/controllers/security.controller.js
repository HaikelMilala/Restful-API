import * as securityService from '../services/security.service.js';
import { sendSuccess } from '../utils/response.js';

export async function listSecurityLogs(req, res) {
  const { logs, meta } = await securityService.listSecurityLogs(req.validated.query);
  return sendSuccess(res, { message: 'Log keamanan berhasil diambil', data: logs, meta });
}
