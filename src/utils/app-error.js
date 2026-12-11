/**
 * Error "yang kita sengaja lempar" (operational error).
 * Error handler akan mengubahnya jadi response JSON dengan status code yang tepat.
 */
export class AppError extends Error {
  constructor(message, statusCode = 500, errors = [], headers = {}) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.errors = errors;
    this.headers = headers;
  }

  static badRequest(message = 'Permintaan tidak valid', errors = []) {
    return new AppError(message, 400, errors);
  }

  static unauthorized(message = 'Autentikasi diperlukan') {
    return new AppError(message, 401);
  }

  static forbidden(message = 'Anda tidak punya akses ke resource ini') {
    return new AppError(message, 403);
  }

  static notFound(message = 'Data tidak ditemukan') {
    return new AppError(message, 404);
  }

  static conflict(message = 'Terjadi konflik data', errors = []) {
    return new AppError(message, 409, errors);
  }

  static unprocessable(message = 'Validasi gagal', errors = []) {
    return new AppError(message, 422, errors);
  }

  static tooManyRequests(message = 'Terlalu banyak request', retryAfterSeconds) {
    const headers = retryAfterSeconds ? { 'Retry-After': String(retryAfterSeconds) } : {};
    return new AppError(message, 429, [], headers);
  }
}
