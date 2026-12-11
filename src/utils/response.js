/** Format sukses: { success: true, message, data, meta? } */
export function sendSuccess(res, { statusCode = 200, message = 'OK', data = null, meta } = {}) {
  const body = { success: true, message, data };
  if (meta) body.meta = meta;
  return res.status(statusCode).json(body);
}

/** 204 No Content: sukses tanpa body (dipakai untuk DELETE). */
export function sendNoContent(res) {
  return res.status(204).send();
}
