import mongoose from 'mongoose';
import Recipe from '../models/Recipe.js';
import User from '../models/User.js';
import Review from '../models/Review.js';
import Category from '../models/Category.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { escapeRegex } from '../utils/normalize.js';

export const getAdminRecipes = asyncHandler(async (req, res) => {
  const { status = 'all', q = '', page = '1', limit = '15' } = req.query;
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 15));
  const skip = (pageNum - 1) * limitNum;

  const filter = {};
  if (['pending', 'approved', 'rejected'].includes(status)) {
    filter.status = status;
  }
  if (q && q.trim()) {
    filter.title = { $regex: escapeRegex(q.trim()), $options: 'i' };
  }

  const [items, total] = await Promise.all([
    Recipe.find(filter)
      .populate('category', 'name slug')
      .populate('author', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Recipe.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: items,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum) || 1,
    },
  });
});

export const updateRecipeStatus = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const { status, rejectionReason = '' } = req.body;

  if (!mongoose.isValidObjectId(id)) {
    return next(new AppError('Mã công thức không hợp lệ', 400));
  }

  const recipe = await Recipe.findById(id);
  if (!recipe) {
    return next(new AppError('Không tìm thấy công thức', 404));
  }

  recipe.status = status;
  recipe.rejectionReason = status === 'rejected' ? String(rejectionReason).trim() : '';
  await recipe.save();

  const updated = await Recipe.findById(recipe._id)
    .populate('category', 'name slug')
    .populate('author', 'name email');

  const labelMap = {
    approved: 'Đã duyệt công thức',
    rejected: 'Đã từ chối công thức',
    pending: 'Đã chuyển công thức về chờ duyệt',
  };

  return res.status(200).json({
    success: true,
    message: labelMap[status] || 'Đã cập nhật trạng thái',
    data: updated,
  });
});

export const getOverviewStats = asyncHandler(async (_req, res) => {
  const [statusAgg, categoryAgg, userCount, reviewCount, hiddenReviewCount, categoryCount] =
    await Promise.all([
      Recipe.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Recipe.aggregate([
        { $match: { status: 'approved' } },
        { $group: { _id: '$category', count: { $sum: 1 } } },
        {
          $lookup: {
            from: 'categories',
            localField: '_id',
            foreignField: '_id',
            as: 'category',
          },
        },
        { $unwind: '$category' },
        {
          $project: {
            _id: 0,
            categoryId: '$category._id',
            name: '$category.name',
            count: 1,
          },
        },
        { $sort: { count: -1 } },
      ]),
      User.countDocuments(),
      Review.countDocuments(),
      Review.countDocuments({ isHidden: true }),
      Category.countDocuments(),
    ]);

  const recipeByStatus = statusAgg.reduce(
    (acc, cur) => ({ ...acc, [cur._id]: cur.count }),
    { pending: 0, approved: 0, rejected: 0 }
  );

  res.status(200).json({
    success: true,
    data: {
      recipeByStatus,
      totalRecipes:
        recipeByStatus.pending + recipeByStatus.approved + recipeByStatus.rejected,
      recipesByCategory: categoryAgg,
      totalUsers: userCount,
      totalReviews: reviewCount,
      hiddenReviews: hiddenReviewCount,
      totalCategories: categoryCount,
    },
  });
});
