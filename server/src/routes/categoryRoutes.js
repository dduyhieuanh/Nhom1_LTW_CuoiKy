import express from 'express';
import { body } from 'express-validator';
import {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from '../controllers/categoryController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';

const router = express.Router();

router.get('/', getCategories);

router.post(
  '/',
  protect,
  authorize('admin'),
  [
    body('name')
      .trim()
      .isLength({ min: 2, max: 60 })
      .withMessage('Tên loại món phải từ 2 đến 60 ký tự'),
    body('description')
      .optional()
      .trim()
      .isLength({ max: 250 })
      .withMessage('Mô tả tối đa 250 ký tự'),
  ],
  validateRequest,
  createCategory
);

router.put(
  '/:id',
  protect,
  authorize('admin'),
  [
    body('name')
      .optional()
      .trim()
      .isLength({ min: 2, max: 60 })
      .withMessage('Tên loại món phải từ 2 đến 60 ký tự'),
    body('description')
      .optional()
      .trim()
      .isLength({ max: 250 })
      .withMessage('Mô tả tối đa 250 ký tự'),
  ],
  validateRequest,
  updateCategory
);

router.delete('/:id', protect, authorize('admin'), deleteCategory);

export default router;
