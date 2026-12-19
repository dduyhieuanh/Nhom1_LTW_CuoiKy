import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import multer from 'multer';
import AppError from '../utils/AppError.js';
import { normalizeText } from '../utils/normalize.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const uploadsDir = path.resolve(__dirname, '../../uploads');

// Đảm bảo thư mục lưu ảnh luôn tồn tại khi server khởi động
fs.mkdirSync(uploadsDir, { recursive: true });

const parsePositiveNumber = (raw, fallback) => {
  const num = Number(raw);
  return Number.isFinite(num) && num > 0 ? num : fallback;
};

export const MAX_IMAGE_SIZE_MB = parsePositiveNumber(process.env.MAX_IMAGE_SIZE_MB, 5);
export const MAX_IMAGE_SIZE_BYTES = Math.round(MAX_IMAGE_SIZE_MB * 1024 * 1024);
export const MAX_UPLOAD_FILES = Math.max(
  1,
  Math.floor(parsePositiveNumber(process.env.MAX_UPLOAD_FILES, 5))
);

// Không cho phép SVG vì SVG có thể chứa script độc hại (XSS)
export const ALLOWED_IMAGE_TYPES = Object.freeze({
  'image/jpeg': { extensions: ['.jpg', '.jpeg'], canonicalExt: '.jpg', label: 'JPG' },
  'image/png': { extensions: ['.png'], canonicalExt: '.png', label: 'PNG' },
  'image/webp': { extensions: ['.webp'], canonicalExt: '.webp', label: 'WEBP' },
  'image/gif': { extensions: ['.gif'], canonicalExt: '.gif', label: 'GIF' },
});

export const ALLOWED_MIME_TYPES = Object.keys(ALLOWED_IMAGE_TYPES);
export const ALLOWED_EXTENSIONS = Object.values(ALLOWED_IMAGE_TYPES).flatMap(
  (entry) => entry.extensions
);

// Khắc phục lỗi mã hóa UTF-8 tiếng Việt của Busboy/Multer (mặc định đọc tên file theo latin1)
export const decodeOriginalName = (rawName = '') => {
  const str = String(rawName || '');
  if (!str || !/[\u0080-\u00ff]/.test(str)) return str;
  const decoded = Buffer.from(str, 'latin1').toString('utf8');
  return decoded.includes('\ufffd') ? str : decoded;
};

const buildSafeFilename = (originalName, ext) => {
  const decodedName = decodeOriginalName(originalName);
  const rawBase = path.basename(decodedName || 'image', path.extname(decodedName || ''));
  const normalizedBase = normalizeText(rawBase)
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 30);
  const safeBase = normalizedBase || 'dish';
  const uniqueId = crypto.randomUUID().slice(0, 12);
  return `${safeBase}-${Date.now()}-${uniqueId}${ext}`;
};

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    fs.mkdirSync(uploadsDir, { recursive: true });
    cb(null, uploadsDir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const typeInfo = ALLOWED_IMAGE_TYPES[file.mimetype];
    const safeExt = typeInfo?.extensions.includes(ext) ? ext : typeInfo?.canonicalExt || '.jpg';
    cb(null, buildSafeFilename(file.originalname, safeExt));
  },
});

const fileFilter = (_req, file, cb) => {
  const mimeType = String(file.mimetype || '').toLowerCase();
  const typeInfo = ALLOWED_IMAGE_TYPES[mimeType];

  if (!typeInfo) {
    return cb(
      new AppError(
        `Định dạng "${mimeType || 'không xác định'}" không được hỗ trợ. Chỉ chấp nhận ảnh JPG, PNG, WEBP hoặc GIF`,
        415
      )
    );
  }

  const ext = path.extname(file.originalname || '').toLowerCase();
  if (!ext || !typeInfo.extensions.includes(ext)) {
    return cb(
      new AppError(
        `Phần mở rộng tệp "${ext || '(không có)'}" không khớp với định dạng ${typeInfo.label}. Vui lòng tải ảnh đúng định dạng JPG, PNG, WEBP hoặc GIF`,
        415
      )
    );
  }

  return cb(null, true);
};

// Kiểm tra magic bytes (chữ ký nhị phân đầu file) để chống giả mạo extension / Content-Type
export const detectImageMimeFromBuffer = (buffer) => {
  if (!buffer || buffer.length < 12) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'image/png';
  }

  // GIF: GIF87a hoặc GIF89a
  const gifHeader = buffer.subarray(0, 6).toString('ascii');
  if (gifHeader === 'GIF87a' || gifHeader === 'GIF89a') {
    return 'image/gif';
  }

  // WEBP: RIFF....WEBP
  const riffHeader = buffer.subarray(0, 4).toString('ascii');
  const webpHeader = buffer.subarray(8, 12).toString('ascii');
  if (riffHeader === 'RIFF' && webpHeader === 'WEBP') {
    return 'image/webp';
  }

  return null;
};

export const removeFileSafely = async (filePath) => {
  if (!filePath) return false;
  const resolved = path.resolve(filePath);
  const safePrefix = uploadsDir.endsWith(path.sep) ? uploadsDir : `${uploadsDir}${path.sep}`;
  if (!resolved.startsWith(safePrefix)) {
    return false;
  }
  try {
    await fs.promises.unlink(resolved);
    return true;
  } catch (err) {
    if (err.code !== 'ENOENT') {
      console.error('Không thể xóa tệp tải lên:', err.message);
    }
    return false;
  }
};

export const removeLocalUploadByUrl = async (url) => {
  if (!url || typeof url !== 'string' || !url.startsWith('/uploads/')) {
    return false;
  }
  const filename = path.basename(url);
  if (!filename || filename === '.' || filename === '..' || filename === '.gitkeep') {
    return false;
  }
  return removeFileSafely(path.join(uploadsDir, filename));
};

const cleanupFiles = async (files) => {
  await Promise.all((files || []).map((file) => removeFileSafely(file.path)));
};

const readFileHeader = async (filePath, length = 16) => {
  const handle = await fs.promises.open(filePath, 'r');
  try {
    const buffer = Buffer.alloc(length);
    const { bytesRead } = await handle.read(buffer, 0, length, 0);
    return buffer.subarray(0, bytesRead);
  } finally {
    await handle.close();
  }
};

// Middleware hậu kiểm: xác minh file không rỗng, dung lượng và chữ ký nhị phân thật trên server
export const verifyUploadedImages = async (req, _res, next) => {
  const files = req.file ? [req.file] : Array.isArray(req.files) ? req.files : [];
  if (files.length === 0) {
    return next();
  }

  try {
    for (const file of files) {
      if (!file.size || file.size <= 0) {
        await cleanupFiles(files);
        return next(new AppError('Tệp ảnh rỗng (0 byte), vui lòng chọn ảnh hợp lệ', 400));
      }

      if (file.size > MAX_IMAGE_SIZE_BYTES) {
        await cleanupFiles(files);
        return next(
          new AppError(
            `Kích thước ảnh vượt quá giới hạn cho phép (tối đa ${MAX_IMAGE_SIZE_MB}MB)`,
            413
          )
        );
      }

      const header = await readFileHeader(file.path, 16);
      const detectedMime = detectImageMimeFromBuffer(header);
      const declaredMime = String(file.mimetype || '').toLowerCase();
      const displayName = decodeOriginalName(file.originalname);

      if (!detectedMime || !ALLOWED_IMAGE_TYPES[detectedMime]) {
        await cleanupFiles(files);
        return next(
          new AppError(
            `Nội dung tệp "${displayName}" không phải ảnh hợp lệ (JPG, PNG, WEBP hoặc GIF)`,
            415
          )
        );
      }

      if (detectedMime !== declaredMime) {
        await cleanupFiles(files);
        const realLabel = ALLOWED_IMAGE_TYPES[detectedMime].label;
        const declaredLabel = ALLOWED_IMAGE_TYPES[declaredMime]?.label || declaredMime;
        return next(
          new AppError(
            `Định dạng thực tế của tệp "${displayName}" (${realLabel}) không khớp với phần mở rộng/loại tệp khai báo (${declaredLabel})`,
            415
          )
        );
      }

      // Gắn mime thực và tên gốc UTF-8 đã chuẩn hóa cho controller sử dụng
      file.verifiedMimeType = detectedMime;
      file.decodedOriginalName = decodeOriginalName(file.originalname);
    }

    return next();
  } catch (err) {
    await cleanupFiles(files);
    return next(err);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_IMAGE_SIZE_BYTES,
    files: MAX_UPLOAD_FILES,
  },
});

export default upload;
