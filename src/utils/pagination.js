export function getOffset(page, limit) {
  return (page - 1) * limit;
}

export function buildMeta({ page, limit, total }) {
  return { page, limit, total, total_pages: Math.max(1, Math.ceil(total / limit)) };
}

/**
 * Ubah "price_per_day:desc" jadi [['price_per_day', 'DESC']].
 * Nama kolom WAJIB lewat whitelist -> user tidak bisa menyuntikkan nama kolom sembarang.
 */
export function parseSort(sort, allowedFields, fallback = ['created_at', 'DESC']) {
  if (!sort) return [fallback];
  const [field, direction = 'asc'] = sort.split(':');
  if (!allowedFields.includes(field)) return [fallback];
  return [[field, direction.toUpperCase() === 'DESC' ? 'DESC' : 'ASC']];
}
