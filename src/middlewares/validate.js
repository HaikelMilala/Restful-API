import { AppError } from '../utils/app-error.js';

/**
 * validate({ params, query, body }) -> hasil validasi ada di req.validated.{params,query,body}
 *
 * Catatan Express 5: req.query itu read-only (getter), jadi hasil yang sudah dibersihkan/dikonversi
 * disimpan di req.validated, dan controller WAJIB membaca dari situ (bukan req.body/req.query mentah).
 * stripUnknown: field yang tidak ada di schema dibuang -> mencegah mass assignment (mis. user
 * mengirim "role": "admin" saat register).
 */
export function validate(schemas) {
  return (req, res, next) => {
    const validated = {};
    const errors = [];

    for (const key of ['params', 'query', 'body']) {
      const schema = schemas[key];
      if (!schema) continue;

      // Express 5: req.body bisa undefined kalau request tanpa body
      const { value, error } = schema.validate(req[key] ?? {}, {
        abortEarly: false,
        stripUnknown: true,
        convert: true,
      });

      if (error) {
        errors.push(
          ...error.details.map((detail) => ({
            field: detail.path.join('.'),
            message: detail.message.replaceAll('"', ''),
          })),
        );
      } else {
        validated[key] = value;
      }
    }

    if (errors.length > 0) return next(AppError.unprocessable('Validasi gagal', errors));

    req.validated = validated;
    return next();
  };
}
