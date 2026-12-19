import AppError from '../utils/AppError.js';
import { MAX_IMAGE_SIZE_MB, MAX_UPLOAD_FILES } from './uploadMiddleware.js';

export const notFoundHandler = (req, _res, next) => {
  next(new AppError(`Không tìm thấy đường dẫn: ${req.method} ${req.originalUrl}`, 404));
};

export const errorHandler = (err, _req, res, _next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Đã xảy ra lỗi máy chủ nội bộ';
  let errors = err.errors || null;

  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Định dạng mã dữ liệu không hợp lệ (${err.path})`;
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    message = errors[0]?.message || 'Dữ liệu đầu vào không hợp lệ';
  } else if (err.code === 11000) {
    statusCode = 409;
    const duplicateKey = Object.keys(err.keyPattern || {})[0] || 'dữ liệu';
    const fieldLabels = {
      email: 'Email này đã được đăng ký',
      name: 'Tên này đã tồn tại',
      slug: 'Đường dẫn phân loại đã tồn tại',
      recipe: 'Bạn đã đánh giá món ăn này rồi',
    };
    message = fieldLabels[duplicateKey] || `Giá trị bị trùng lặp ở trường ${duplicateKey}`;
  } else if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Token xác thực không hợp lệ';
  } else if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Phiên đăng nhập đã hết hạn';
  } else if (err.name === 'MulterError') {
    const multerMessages = {
      LIMIT_FILE_SIZE: {
        status: 413,
        message: `Kích thước ảnh vượt quá giới hạn cho phép (tối đa ${MAX_IMAGE_SIZE_MB}MB)`,
      },
      LIMIT_FILE_COUNT: {
        status: 400,
        message: `Chỉ được tải lên tối đa ${MAX_UPLOAD_FILES} ảnh mỗi lần`,
      },
      LIMIT_UNEXPECTED_FILE: {
        status: 400,
        message: 'Tên trường hoặc số lượng tệp không hợp lệ (dùng trường "image" hoặc "images")',
      },
      MISSING_FIELD_NAME: {
        status: 400,
        message: 'Thiếu tên trường tệp tải lên',
      },
    };
    const mapped = multerMessages[err.code];
    statusCode = mapped?.status || 400;
    message = mapped?.message || `Lỗi khi tải tệp ảnh lên (${err.code})`;
  }

  const responseBody = {
    success: false,
    message,
  };

  if (errors) {
    responseBody.errors = errors;
  }

  if (process.env.NODE_ENV !== 'production' && statusCode >= 500) {
    responseBody.stack = err.stack;
  }

  res.status(statusCode).json(responseBody);
};
