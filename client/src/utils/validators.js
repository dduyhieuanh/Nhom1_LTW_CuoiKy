import { IMAGE_UPLOAD_CONFIG } from './constants';

export const isValidEmail = (email = '') =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim());

export const isValidImageUrl = (url = '') => {
  const trimmed = String(url || '').trim();
  if (!trimmed) return true;
  return /^(\/images\/|\/uploads\/|https?:\/\/)/i.test(trimmed);
};

// Kiểm tra nhanh phía client để phản hồi UX ngay lập tức (server vẫn luôn kiểm tra lại nghiêm ngặt)
export const validateImageFile = (file, config = {}) => {
  if (!file) return 'Vui lòng chọn tệp ảnh';

  const allowedMimeTypes = config.allowedMimeTypes || IMAGE_UPLOAD_CONFIG.ALLOWED_MIME_TYPES;
  const allowedExtensions = config.allowedExtensions || IMAGE_UPLOAD_CONFIG.ALLOWED_EXTENSIONS;
  const allowedLabels = config.allowedLabels || IMAGE_UPLOAD_CONFIG.ALLOWED_LABELS;
  const maxFileSizeMB = config.maxFileSizeMB || IMAGE_UPLOAD_CONFIG.MAX_SIZE_MB;
  const maxFileSizeBytes =
    config.maxFileSizeBytes || Math.round(maxFileSizeMB * 1024 * 1024);

  const labelsText = allowedLabels.join(', ');
  const fileName = String(file.name || '').toLowerCase();
  const dotIdx = fileName.lastIndexOf('.');
  const ext = dotIdx >= 0 ? fileName.slice(dotIdx) : '';
  const mime = String(file.type || '').toLowerCase();

  if (!allowedMimeTypes.includes(mime)) {
    return `Định dạng tệp không hợp lệ. Chỉ chấp nhận ảnh ${labelsText}`;
  }

  if (!ext || !allowedExtensions.includes(ext)) {
    return `Phần mở rộng "${ext || '(không có)'}" không được hỗ trợ. Chỉ chấp nhận ${labelsText}`;
  }

  if (!file.size || file.size <= 0) {
    return 'Tệp ảnh rỗng (0 byte), vui lòng chọn ảnh khác';
  }

  if (file.size > maxFileSizeBytes) {
    return `Kích thước ảnh vượt quá giới hạn ${maxFileSizeMB}MB`;
  }

  return '';
};

export const validateLoginForm = ({ email, password }) => {
  const errors = {};
  if (!email.trim()) {
    errors.email = 'Vui lòng nhập email';
  } else if (!isValidEmail(email)) {
    errors.email = 'Email không đúng định dạng';
  }
  if (!password) {
    errors.password = 'Vui lòng nhập mật khẩu';
  }
  return errors;
};

export const validateRegisterForm = ({ name, email, password, confirmPassword }) => {
  const errors = {};
  if (!name.trim() || name.trim().length < 2) {
    errors.name = 'Họ tên phải có ít nhất 2 ký tự';
  }
  if (!email.trim()) {
    errors.email = 'Vui lòng nhập email';
  } else if (!isValidEmail(email)) {
    errors.email = 'Email không đúng định dạng';
  }
  if (!password || password.length < 6) {
    errors.password = 'Mật khẩu phải có ít nhất 6 ký tự';
  }
  if (confirmPassword !== password) {
    errors.confirmPassword = 'Mật khẩu xác nhận không khớp';
  }
  return errors;
};

export const validateRecipeForm = (form) => {
  const errors = {};
  if (!form.title.trim() || form.title.trim().length < 3) {
    errors.title = 'Tên công thức phải có ít nhất 3 ký tự';
  }
  if (!form.description.trim() || form.description.trim().length < 10) {
    errors.description = 'Mô tả ngắn phải có ít nhất 10 ký tự';
  }
  if (!form.category) {
    errors.category = 'Vui lòng chọn loại món';
  }
  if (form.imageUrl && !isValidImageUrl(form.imageUrl)) {
    errors.imageUrl = 'URL ảnh không hợp lệ (chỉ chấp nhận http/https hoặc ảnh tải lên)';
  }
  const prep = Number(form.prepTime);
  if (form.prepTime === '' || Number.isNaN(prep) || prep < 0) {
    errors.prepTime = 'Thời gian chuẩn bị phải là số >= 0';
  }
  const cook = Number(form.cookTime);
  if (form.cookTime === '' || Number.isNaN(cook) || cook < 1) {
    errors.cookTime = 'Thời gian nấu phải >= 1 phút';
  }
  const servings = Number(form.servings);
  if (form.servings === '' || Number.isNaN(servings) || servings < 1 || servings > 50) {
    errors.servings = 'Khẩu phần từ 1 đến 50 người';
  }

  const ingredientErrors = form.ingredients.map((item) => {
    const rowErr = {};
    if (!item.name.trim()) rowErr.name = 'Nhập tên nguyên liệu';
    const qty = Number(item.quantity);
    if (item.quantity === '' || Number.isNaN(qty) || qty <= 0) rowErr.quantity = 'SL > 0';
    if (!item.unit.trim()) rowErr.unit = 'Nhập đơn vị';
    return rowErr;
  });

  if (form.ingredients.length === 0) {
    errors.ingredients = 'Cần ít nhất 1 nguyên liệu';
  } else if (ingredientErrors.some((e) => Object.keys(e).length > 0)) {
    errors.ingredientItems = ingredientErrors;
  }

  const stepErrors = form.steps.map((step) => {
    const rowErr = {};
    if (!step.instruction.trim()) rowErr.instruction = 'Nhập hướng dẫn bước làm';
    if (step.imageUrl && !isValidImageUrl(step.imageUrl)) {
      rowErr.imageUrl = 'URL ảnh không hợp lệ (http/https hoặc ảnh tải lên)';
    }
    return rowErr;
  });

  if (form.steps.length === 0) {
    errors.steps = 'Cần ít nhất 1 bước làm';
  } else if (stepErrors.some((e) => Object.keys(e).length > 0)) {
    errors.stepItems = stepErrors;
  }

  return errors;
};

export const validateReviewForm = ({ rating, comment }) => {
  const errors = {};
  if (!rating || rating < 1 || rating > 5) {
    errors.rating = 'Vui lòng chọn số sao từ 1 đến 5';
  }
  if (!comment.trim() || comment.trim().length < 3) {
    errors.comment = 'Bình luận phải có ít nhất 3 ký tự';
  }
  return errors;
};
