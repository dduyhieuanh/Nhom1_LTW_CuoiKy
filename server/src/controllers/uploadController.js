import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';

export const uploadImage = asyncHandler(async (req, res, next) => {
  if (!req.file) {
    return next(new AppError('Vui lòng chọn tệp ảnh để tải lên', 400));
  }

  return res.status(201).json({
    success: true,
    message: 'Tải ảnh lên thành công',
    data: {
      url: `/uploads/${req.file.filename}`,
      filename: req.file.filename,
    },
  });
});
