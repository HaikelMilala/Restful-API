/** Info request yang dipakai untuk log keamanan. */
export function getRequestContext(req) {
  return {
    ip: req.ip ?? null,
    userAgent: (req.get('user-agent') ?? '').slice(0, 255) || null,
  };
}
