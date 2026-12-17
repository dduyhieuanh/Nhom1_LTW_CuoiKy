import mongoose from 'mongoose';
import Review from '../models/Review.js';
import Recipe from '../models/Recipe.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';

export const getRecipeReviews = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return next(new AppError('Mã công thức không hợp lệ', 400));
  }

  const filter = { recipe: id };
  if (req.user?.role !== 'admin' || req.query.includeHidden !== 'true') {
    filter.isHidden = false;
  }

  const reviews = await Review.find(filter)
    .populate('user', 'name avatar')
    .sort({ createdAt: -1 })
    .lean();

  return res.status(200).json({
    success: true,
    data: reviews,
  });
});

export const createReview = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const { rating, comment } = req.body;

  if (!mongoose.isValidObjectId(id)) {
    return next(new AppError('Mã công thức không hợp lệ', 400));
  }

  const recipe = await Recipe.findById(id);
  if (!recipe || recipe.status !== 'approved') {
    return next(new AppError('Không tìm thấy công thức đã duyệt để đánh giá', 404));
  }

  const existing = await Review.findOne({ recipe: id, user: req.user._id });
  if (existing) {
    return next(
      new AppError('Bạn đã đánh giá món ăn này rồi. Hãy chỉnh sửa đánh giá hiện có.', 409)
    );
  }

  const review = await Review.create({
    recipe: id,
    user: req.user._id,
    rating: Number(rating),
    comment: comment.trim(),
  });

  await Review.recalculateRecipeRating(id);

  const populated = await Review.findById(review._id).populate('user', 'name avatar');

  return res.status(201).json({
    success: true,
    message: 'Cảm ơn bạn đã gửi đánh giá',
    data: populated,
  });
});

export const updateReview = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const { rating, comment } = req.body;

  if (!mongoose.isValidObjectId(id)) {
    return next(new AppError('Mã đánh giá không hợp lệ', 400));
  }

  const review = await Review.findById(id);
  if (!review) {
    return next(new AppError('Không tìm thấy đánh giá', 404));
  }

  if (review.user.toString() !== req.user._id.toString()) {
    return next(new AppError('Bạn chỉ có thể sửa đánh giá của chính mình', 403));
  }

  if (rating !== undefined) review.rating = Number(rating);
  if (comment !== undefined) review.comment = comment.trim();
  await review.save();

  await Review.recalculateRecipeRating(review.recipe);

  const populated = await Review.findById(review._id).populate('user', 'name avatar');

  return res.status(200).json({
    success: true,
    message: 'Cập nhật đánh giá thành công',
    data: populated,
  });
});

export const deleteReview = asyncHandler(async (req, res, next) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    return next(new AppError('Mã đánh giá không hợp lệ', 400));
  }

  const review = await Review.findById(id);
  if (!review) {
    return next(new AppError('Không tìm thấy đánh giá', 404));
  }

  const isAdmin = req.user.role === 'admin';
  const isOwner = review.user.toString() === req.user._id.toString();
  if (!isAdmin && !isOwner) {
    return next(new AppError('Bạn không có quyền xóa đánh giá này', 403));
  }

  const recipeId = review.recipe;
  await review.deleteOne();
  await Review.recalculateRecipeRating(recipeId);

  return res.status(200).json({
    success: true,
    message: 'Đã xóa đánh giá thành công',
  });
});

export const getAllReviewsAdmin = asyncHandler(async (req, res) => {
  const { visibility = 'all', page = '1', limit = '15' } = req.query;
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 15));
  const skip = (pageNum - 1) * limitNum;

  const filter = {};
  if (visibility === 'hidden') filter.isHidden = true;
  if (visibility === 'visible') filter.isHidden = false;

  const [items, total] = await Promise.all([
    Review.find(filter)
      .populate('user', 'name email role')
      .populate('recipe', 'title imageUrl')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Review.countDocuments(filter),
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

export const toggleReviewVisibility = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const { isHidden, hiddenReason = '' } = req.body;

  if (!mongoose.isValidObjectId(id)) {
    return next(new AppError('Mã đánh giá không hợp lệ', 400));
  }

  const review = await Review.findById(id);
  if (!review) {
    return next(new AppError('Không tìm thấy đánh giá', 404));
  }

  review.isHidden = Boolean(isHidden);
  review.hiddenReason = review.isHidden ? String(hiddenReason).trim() : '';
  await review.save();

  await Review.recalculateRecipeRating(review.recipe);

  return res.status(200).json({
    success: true,
    message: review.isHidden
      ? 'Đã ẩn bình luận vi phạm'
      : 'Đã hiển thị lại bình luận',
    data: review,
  });
});
