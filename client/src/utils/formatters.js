export const formatTime = (minutes = 0) => {
  const total = Number(minutes) || 0;
  if (total < 60) return `${total} phút`;
  const h = Math.floor(total / 60);
  const m = total % 60;
  return m > 0 ? `${h} giờ ${m} phút` : `${h} giờ`;
};

export const formatDate = (dateStr) => {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
};

export const formatQuantity = (value) => {
  const num = Number(value);
  if (Number.isNaN(num)) return value;
  return Number.isInteger(num) ? String(num) : String(Math.round(num * 100) / 100);
};

export const getMondayISO = (inputDate) => {
  const date = inputDate ? new Date(`${inputDate}T00:00:00`) : new Date();
  const day = date.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  date.setDate(date.getDate() + diff);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const shiftWeekISO = (weekStartISO, deltaWeeks) => {
  const date = new Date(`${weekStartISO}T00:00:00`);
  date.setDate(date.getDate() + deltaWeeks * 7);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const getWeekRangeLabel = (weekStartISO) => {
  const start = new Date(`${weekStartISO}T00:00:00`);
  const end = new Date(`${weekStartISO}T00:00:00`);
  end.setDate(end.getDate() + 6);
  const fmt = (dt) =>
    `${String(dt.getDate()).padStart(2, '0')}/${String(dt.getMonth() + 1).padStart(2, '0')}`;
  return `${fmt(start)} – ${fmt(end)}/${end.getFullYear()}`;
};

export const getDayDateLabel = (weekStartISO, dayOffset) => {
  const dt = new Date(`${weekStartISO}T00:00:00`);
  dt.setDate(dt.getDate() + dayOffset);
  return `${String(dt.getDate()).padStart(2, '0')}/${String(dt.getMonth() + 1).padStart(2, '0')}`;
};

export const getImageUrl = (url) => {
  if (!url) return '/images/default-recipe.svg';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  const apiBase = import.meta.env.VITE_API_URL || '';
  if (url.startsWith('/uploads/') && apiBase.startsWith('http')) {
    const origin = apiBase.replace(/\/api\/?$/, '');
    return `${origin}${url}`;
  }
  return url;
};

export const formatFileSize = (bytes = 0) => {
  const num = Number(bytes) || 0;
  if (num < 1024) return `${num} B`;
  if (num < 1024 * 1024) return `${(num / 1024).toFixed(1)} KB`;
  return `${(num / (1024 * 1024)).toFixed(2)} MB`;
};

export const extractErrorMessage = (error, fallback = 'Đã xảy ra lỗi, vui lòng thử lại') =>
  error?.response?.data?.message || error?.message || fallback;
