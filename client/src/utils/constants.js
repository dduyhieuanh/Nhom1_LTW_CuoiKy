export const DIFFICULTY_OPTIONS = [
  { value: 'easy', label: 'Dễ' },
  { value: 'medium', label: 'Trung bình' },
  { value: 'hard', label: 'Khó' },
];

export const DIFFICULTY_META = {
  easy: { label: 'Dễ', variant: 'success' },
  medium: { label: 'Trung bình', variant: 'warning' },
  hard: { label: 'Khó', variant: 'danger' },
};

export const STATUS_META = {
  pending: { label: 'Chờ duyệt', variant: 'warning' },
  approved: { label: 'Đã duyệt', variant: 'success' },
  rejected: { label: 'Từ chối', variant: 'danger' },
};

export const TIME_FILTER_OPTIONS = [
  { value: '', label: 'Mọi thời gian' },
  { value: '15', label: 'Dưới 15 phút' },
  { value: '30', label: 'Dưới 30 phút' },
  { value: '60', label: 'Dưới 60 phút' },
  { value: '120', label: 'Dưới 2 giờ' },
];

export const SORT_OPTIONS = [
  { value: 'newest', label: 'Mới nhất' },
  { value: 'rating', label: 'Đánh giá cao nhất' },
  { value: 'fastest', label: 'Nấu nhanh nhất' },
];

export const DAYS_OF_WEEK = [
  { index: 0, label: 'Thứ 2', short: 'T2' },
  { index: 1, label: 'Thứ 3', short: 'T3' },
  { index: 2, label: 'Thứ 4', short: 'T4' },
  { index: 3, label: 'Thứ 5', short: 'T5' },
  { index: 4, label: 'Thứ 6', short: 'T6' },
  { index: 5, label: 'Thứ 7', short: 'T7' },
  { index: 6, label: 'Chủ nhật', short: 'CN' },
];

export const MEAL_TYPES = [
  { value: 'breakfast', label: 'Bữa sáng' },
  { value: 'lunch', label: 'Bữa trưa' },
  { value: 'dinner', label: 'Bữa tối' },
];

export const COMMON_UNITS = [
  'g',
  'kg',
  'ml',
  'l',
  'quả',
  'củ',
  'tép',
  'nhánh',
  'bó',
  'lát',
  'thìa canh',
  'thìa cà phê',
];

export const IMAGE_UPLOAD_CONFIG = {
  ALLOWED_MIME_TYPES: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
  ALLOWED_EXTENSIONS: ['.jpg', '.jpeg', '.png', '.webp', '.gif'],
  ALLOWED_LABELS: ['JPG', 'PNG', 'WEBP', 'GIF'],
  ACCEPT_ATTR: 'image/jpeg,image/png,image/webp,image/gif,.jpg,.jpeg,.png,.webp,.gif',
  MAX_SIZE_MB: 5,
  MAX_SIZE_BYTES: 5 * 1024 * 1024,
  MAX_FILES: 5,
};
