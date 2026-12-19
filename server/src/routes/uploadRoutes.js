import express from 'express';
import upload, {
  MAX_UPLOAD_FILES,
  verifyUploadedImages,
} from '../middleware/uploadMiddleware.js';
import { protect } from '../middleware/authMiddleware.js';
import {
  getUploadConfig,
  uploadImage,
  uploadImages,
} from '../controllers/uploadController.js';

const router = express.Router();

// Trả về quy tắc kiểm tra định dạng & dung lượng ảnh của server
router.get('/config', getUploadConfig);

// Upload 1 ảnh (ảnh đại diện món ăn hoặc ảnh từng bước làm)
router.post('/', protect, upload.single('image'), verifyUploadedImages, uploadImage);

// Upload nhiều ảnh cùng lúc (tối đa MAX_UPLOAD_FILES ảnh/lần)
router.post(
  '/multiple',
  protect,
  upload.array('images', MAX_UPLOAD_FILES),
  verifyUploadedImages,
  uploadImages
);

export default router;
