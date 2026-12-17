import express from 'express';
import { body } from 'express-validator';
import {
  getAllReviewsAdmin,
  updateReview,
  deleteReview,
  toggleReviewVisibility,
} from '../controllers/reviewController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';

const router = express.Router();

router.get('/', protect, authorize('admin'), getAllReviewsAdmin);

router.put(
  '/:id',
  protect,
  [
    body('rating')
      .optional()
      .isInt({ min: 1, max: 5 })
      .withMessage('Số sao phải từ 1 đến 5'),
    body('comment')
      .optional()
      .trim()
      .isLength({ min: 3, max: 800 })
      .withMessage('Bình luận phải từ 3 đến 800 ký tự'),
  ],
  validateRequest,
  updateReview
);

router.patch(
  '/:id/visibility',
  protect,
  authorize('admin'),
  [
    body('isHidden').isBoolean().withMessage('Trạng thái ẩn/hiện không hợp lệ'),
    body('hiddenReason')
      .optional()
      .trim()
      .isLength({ max: 200 })
      .withMessage('Lý do tối đa 200 ký tự'),
  ],
  validateRequest,
  toggleReviewVisibility
);

router.delete('/:id', protect, deleteReview);

export default router;
