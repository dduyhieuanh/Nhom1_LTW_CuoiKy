import express from 'express';
import { body } from 'express-validator';
import {
  getMealPlan,
  setMealSlot,
  getShoppingList,
  clearMealPlan,
} from '../controllers/mealPlanController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/', getMealPlan);
router.get('/shopping-list', getShoppingList);
router.put(
  '/slot',
  [
    body('dayOfWeek')
      .isInt({ min: 0, max: 6 })
      .withMessage('Ngày trong tuần phải từ 0 (Thứ 2) đến 6 (Chủ nhật)'),
    body('mealType')
      .isIn(['breakfast', 'lunch', 'dinner'])
      .withMessage('Bữa ăn không hợp lệ'),
  ],
  validateRequest,
  setMealSlot
);
router.delete('/', clearMealPlan);

export default router;
