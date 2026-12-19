import express from 'express';
import { body } from 'express-validator';
import {
  getRecipes,
  getTopRatedRecipes,
  getMyRecipes,
  getRecipeById,
  createRecipe,
  updateRecipe,
  deleteRecipe,
} from '../controllers/recipeController.js';
import { getRecipeReviews, createReview } from '../controllers/reviewController.js';
import { protect, optionalAuth } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';

const router = express.Router();

const SAFE_IMAGE_URL_REGEX = /^(\/images\/|\/uploads\/|https?:\/\/)/i;

const isSafeImageUrl = (value) => {
  if (value === undefined || value === null || String(value).trim() === '') return true;
  return SAFE_IMAGE_URL_REGEX.test(String(value).trim());
};

const recipeValidation = [
  body('title')
    .trim()
    .isLength({ min: 3, max: 120 })
    .withMessage('Tên công thức phải từ 3 đến 120 ký tự'),
  body('description')
    .trim()
    .isLength({ min: 10, max: 600 })
    .withMessage('Mô tả ngắn phải từ 10 đến 600 ký tự'),
  body('imageUrl')
    .optional({ checkFalsy: true })
    .custom(isSafeImageUrl)
    .withMessage('Đường dẫn ảnh đại diện không hợp lệ (chỉ chấp nhận URL http/https hoặc ảnh đã tải lên)'),
  body('category').notEmpty().withMessage('Vui lòng chọn loại món'),
  body('prepTime')
    .isFloat({ min: 0, max: 1440 })
    .withMessage('Thời gian chuẩn bị phải từ 0 đến 1440 phút'),
  body('cookTime')
    .isFloat({ min: 1, max: 1440 })
    .withMessage('Thời gian nấu phải từ 1 đến 1440 phút'),
  body('servings')
    .isInt({ min: 1, max: 50 })
    .withMessage('Khẩu phần phải từ 1 đến 50 người'),
  body('difficulty')
    .isIn(['easy', 'medium', 'hard'])
    .withMessage('Độ khó không hợp lệ'),
  body('ingredients')
    .isArray({ min: 1 })
    .withMessage('Cần ít nhất 1 nguyên liệu'),
  body('ingredients.*.name')
    .trim()
    .notEmpty()
    .withMessage('Tên nguyên liệu không được để trống'),
  body('ingredients.*.quantity')
    .isFloat({ gt: 0 })
    .withMessage('Số lượng nguyên liệu phải lớn hơn 0'),
  body('ingredients.*.unit')
    .trim()
    .notEmpty()
    .withMessage('Đơn vị nguyên liệu không được để trống'),
  body('steps').isArray({ min: 1 }).withMessage('Cần ít nhất 1 bước thực hiện'),
  body('steps.*.instruction')
    .trim()
    .notEmpty()
    .withMessage('Nội dung bước làm không được để trống'),
  body('steps.*.imageUrl')
    .optional({ checkFalsy: true })
    .custom(isSafeImageUrl)
    .withMessage('Đường dẫn ảnh bước làm không hợp lệ (chỉ chấp nhận URL http/https hoặc ảnh đã tải lên)'),
];

const reviewValidation = [
  body('rating')
    .isInt({ min: 1, max: 5 })
    .withMessage('Số sao phải là số nguyên từ 1 đến 5'),
  body('comment')
    .trim()
    .isLength({ min: 3, max: 800 })
    .withMessage('Nội dung bình luận từ 3 đến 800 ký tự'),
];

// Đặt route tĩnh trước route động /:id
router.get('/top-rated', getTopRatedRecipes);
router.get('/my', protect, getMyRecipes);

router.get('/', getRecipes);
router.post('/', protect, recipeValidation, validateRequest, createRecipe);

router.get('/:id', optionalAuth, getRecipeById);
router.put('/:id', protect, recipeValidation, validateRequest, updateRecipe);
router.delete('/:id', protect, deleteRecipe);

router.get('/:id/reviews', optionalAuth, getRecipeReviews);
router.post('/:id/reviews', protect, reviewValidation, validateRequest, createReview);

export default router;
