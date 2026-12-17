import Category from '../models/Category.js';
import Recipe from '../models/Recipe.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';

export const getCategories = asyncHandler(async (_req, res) => {
  const counts = await Recipe.aggregate([
    { $match: { status: 'approved' } },
    { $group: { _id: '$category', recipeCount: { $sum: 1 } } },
  ]);

  const countMap = counts.reduce((acc, item) => {
    acc[item._id.toString()] = item.recipeCount;
    return acc;
  }, {});

  const categories = await Category.find().sort({ name: 1 }).lean();
  const data = categories.map((cat) => ({
    ...cat,
    recipeCount: countMap[cat._id.toString()] || 0,
  }));

  res.status(200).json({
    success: true,
    data,
  });
});

export const createCategory = asyncHandler(async (req, res) => {
  const { name, description } = req.body;
  const category = await Category.create({
    name: name.trim(),
    description: description?.trim() || '',
  });

  res.status(201).json({
    success: true,
    message: 'Thêm loại món thành công',
    data: category,
  });
});

export const updateCategory = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const { name, description } = req.body;

  const category = await Category.findById(id);
  if (!category) {
    return next(new AppError('Không tìm thấy loại món', 404));
  }

  if (typeof name === 'string') {
    category.name = name.trim();
  }
  if (typeof description === 'string') {
    category.description = description.trim();
  }

  await category.save();

  return res.status(200).json({
    success: true,
    message: 'Cập nhật loại món thành công',
    data: category,
  });
});

export const deleteCategory = asyncHandler(async (req, res, next) => {
  const { id } = req.params;

  const category = await Category.findById(id);
  if (!category) {
    return next(new AppError('Không tìm thấy loại món', 404));
  }

  const usedCount = await Recipe.countDocuments({ category: id });
  if (usedCount > 0) {
    return next(
      new AppError(
        `Không thể xóa loại món đang có ${usedCount} công thức sử dụng`,
        400
      )
    );
  }

  await category.deleteOne();

  return res.status(200).json({
    success: true,
    message: 'Đã xóa loại món thành công',
  });
});
