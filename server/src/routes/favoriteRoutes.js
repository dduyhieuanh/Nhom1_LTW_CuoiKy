import express from 'express';
import { body } from 'express-validator';
import {
  getFavorites,
  addFavorite,
  removeFavorite,
} from '../controllers/favoriteController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/', getFavorites);
router.post(
  '/',
  [body('recipeId').notEmpty().withMessage('Thiếu mã công thức')],
  validateRequest,
  addFavorite
);
router.delete('/:recipeId', removeFavorite);

export default router;
