const UNIT_ALIAS_MAP = {
  gam: 'g',
  gr: 'g',
  gram: 'g',
  g: 'g',
  kg: 'kg',
  kilogram: 'kg',
  ky: 'kg',
  ml: 'ml',
  l: 'l',
  lit: 'l',
  'lít': 'l',
  'muỗng canh': 'thìa canh',
  'muong canh': 'thìa canh',
  tbsp: 'thìa canh',
  'muỗng cà phê': 'thìa cà phê',
  'muong ca phe': 'thìa cà phê',
  tsp: 'thìa cà phê',
  'trái': 'quả',
  trai: 'quả',
  qua: 'quả',
  cu: 'củ',
  tep: 'tép',
  nhanh: 'nhánh',
  bo: 'bó',
  lat: 'lát',
};

export const normalizeText = (value = '') =>
  String(value)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export const normalizeUnit = (unit = '') => {
  const cleaned = String(unit).toLowerCase().replace(/\s+/g, ' ').trim();
  const folded = normalizeText(cleaned);
  return UNIT_ALIAS_MAP[cleaned] || UNIT_ALIAS_MAP[folded] || cleaned;
};

export const createSlug = (value = '') =>
  normalizeText(value).replace(/\s+/g, '-');

export const escapeRegex = (value = '') =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const getMondayISO = (inputDate) => {
  const date = inputDate ? new Date(`${inputDate}T00:00:00`) : new Date();
  if (Number.isNaN(date.getTime())) {
    const now = new Date();
    const day = now.getDay();
    const diff = day === 0 ? -6 : 1 - day;
    now.setDate(now.getDate() + diff);
    return formatLocalDate(now);
  }
  const day = date.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  date.setDate(date.getDate() + diff);
  return formatLocalDate(date);
};

export const formatLocalDate = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};
