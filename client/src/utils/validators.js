export const isValidEmail = (email = '') =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim());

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
