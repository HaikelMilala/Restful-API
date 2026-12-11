import { AppError } from '../utils/app-error.js';
import { logSecurityEvent, SECURITY_EVENTS } from '../services/security.service.js';
import { getRequestContext } from '../utils/request-context.js';

/**
 * Batasi berdasarkan role. Pakai SETELAH authenticate.
 * Contoh: router.post('/', authenticate, authorize('admin'), handler)
 */
export function authorize(...allowedRoles) {
  return async (req, res, next) => {
    if (!req.user) throw AppError.unauthorized();

    if (!allowedRoles.includes(req.user.role)) {
      await logSecurityEvent({
        eventType: SECURITY_EVENTS.FORBIDDEN_ACCESS,
        userId: req.user.id,
        identifier: `${req.method} ${req.baseUrl}${req.path}`,
        ctx: getRequestContext(req),
      });
      throw AppError.forbidden();
    }
    next();
  };
}
