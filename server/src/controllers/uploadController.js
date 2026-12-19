import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import {
  ALLOWED_EXTENSIONS,
  ALLOWED_IMAGE_TYPES,
  ALLOWED_MIME_TYPES,
  MAX_IMAGE_SIZE_BYTES,
  MAX_IMAGE_SIZE_MB,
  MAX_UPLOAD_FILES,
  decodeOriginalName,
} from '../middleware/uploadMiddleware.js';

const formatFileSize = (bytes = 0) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const buildUploadPayload = (file) => {
  const mimeType = file.verifiedMimeType || file.mimetype;
  return {
    url: `/uploads/${file.filename}`,
    filename: file.filename,
    originalName: file.decodedOriginalName || decodeOriginalName(file.originalname),
    mimeType,
    format: ALLOWED_IMAGE_TYPES[mimeType]?.label || mimeType,
    size: file.size,
    sizeFormatted: formatFileSize(file.size),
  };
};

export const getUploadConfig = (_req, res) => {
  res.status(200).json({
    success: true,
    data: {
      allowedMimeTypes: ALLOWED_MIME_TYPES,
      allowedExtensions: ALLOWED_EXTENSIONS,
      allowedLabels: ALLOWED_MIME_TYPES.map((mime) => ALLOWED_IMAGE_TYPES[mime].label),
      maxFileSizeBytes: MAX_IMAGE_SIZE_BYTES,
      maxFileSizeMB: MAX_IMAGE_SIZE_MB,
      maxFiles: MAX_UPLOAD_FILES,
    },
  });
};

export const uploadImage = asyncHandler(async (req, res, next) => {
  if (!req.file) {
    return next(new AppError('Vui lòng chọn tệp ảnh để tải lên (trường "image")', 400));
  }

  return res.status(201).json({
    success: true,
    message: 'Tải ảnh lên thành công',
    data: buildUploadPayload(req.file),
  });
});

export const uploadImages = asyncHandler(async (req, res, next) => {
  if (!Array.isArray(req.files) || req.files.length === 0) {
    return next(new AppError('Vui lòng chọn ít nhất 1 tệp ảnh để tải lên (trường "images")', 400));
  }

  const items = req.files.map(buildUploadPayload);

  return res.status(201).json({
    success: true,
    message: `Đã tải lên ${items.length} ảnh thành công`,
    data: {
      items,
      count: items.length,
    },
  });
});
