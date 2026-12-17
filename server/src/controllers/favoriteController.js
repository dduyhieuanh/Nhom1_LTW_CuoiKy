import mongoose from 'mongoose';
import Favorite from '../models/Favorite.js';
import Recipe from '../models/Recipe.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';

export const getFavorites = asyncHandler(async (req, res) => {
  const favorites = await Favorite.find({ user: req.user._id })
    .populate({
      path: 'recipe',
      select:
        'title description imageUrl category author prepTime cookTime totalTime servings difficulty averageRating reviewCount status',
      populate: [
        { path: 'category', select: 'name slug' },
        { path: 'author', select: 'name avatar' },
      ],
    })
    .sort({ createdAt: -1 })
    .lean();

  const recipes = favorites
    .map((fav) => fav.recipe)
    .filter((recipe) => recipe && recipe.status === 'approved');

  res.status(200).json({
    success: true,
    data: recipes,
  });
});

export const addFavorite = asyncHandler(async (req, res, next) => {
  const { recipeId } = req.body;
  if (!mongoose.isValidObjectId(recipeId)) {
    return next(new AppError('Mã công thức không hợp lệ', 400));
  }

  const recipe = await Recipe.findById(recipeId)
    .populate('category', 'name slug')
    .populate('author', 'name avatar');

  if (!recipe || recipe.status !== 'approved') {
    return next(new AppError('Không tìm thấy công thức đã duyệt', 404));
  }

  const existing = await Favorite.findOne({ user: req.user._id, recipe: recipeId });
  if (existing) {
    return res.status(200).json({
      success: true,
      message: 'Món ăn đã có trong danh sách yêu thích',
      data: recipe,
    });
  }

  await Favorite.create({ user: req.user._id, recipe: recipeId });

  return res.status(201).json({
    success: true,
    message: 'Đã lưu vào món yêu thích',
    data: recipe,
  });
});

export const removeFavorite = asyncHandler(async (req, res, next) => {
  const { recipeId } = req.params;
  if (!mongoose.isValidObjectId(recipeId)) {
    return next(new AppError('Mã công thức không hợp lệ', 400));
  }

  await Favorite.findOneAndDelete({ user: req.user._id, recipe: recipeId });

  return res.status(200).json({
    success: true,
    message: 'Đã bỏ khỏi danh sách yêu thích',
    data: { recipeId },
  });
});
