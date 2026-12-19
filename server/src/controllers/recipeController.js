import mongoose from 'mongoose';
import Recipe from '../models/Recipe.js';
import Category from '../models/Category.js';
import Review from '../models/Review.js';
import Favorite from '../models/Favorite.js';
import MealPlan from '../models/MealPlan.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { escapeRegex, normalizeText } from '../utils/normalize.js';
import { removeLocalUploadByUrl } from '../middleware/uploadMiddleware.js';

const parseIngredientsQuery = (raw) => {
  if (!raw || typeof raw !== 'string') return [];
  const seen = new Set();
  return raw
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
    .reduce((acc, part) => {
      const normalized = normalizeText(part);
      if (normalized && !seen.has(normalized)) {
        seen.add(normalized);
        return [...acc, { raw: part, normalized }];
      }
      return acc;
    }, []);
};

export const getRecipes = asyncHandler(async (req, res) => {
  const {
    q = '',
    category = '',
    maxTime = '',
    difficulty = '',
    ingredients = '',
    sort = 'newest',
    page = '1',
    limit = '9',
  } = req.query;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 9));
  const skip = (pageNum - 1) * limitNum;

  const matchStage = { status: 'approved' };

  if (q && q.trim()) {
    const trimmed = q.trim();
    const normalizedQ = normalizeText(trimmed);
    const orConditions = [
      { title: { $regex: escapeRegex(trimmed), $options: 'i' } },
    ];
    if (normalizedQ) {
      orConditions.push({
        searchTitle: { $regex: escapeRegex(normalizedQ), $options: 'i' },
      });
    }
    matchStage.$or = orConditions;
  }

  if (category && mongoose.isValidObjectId(category)) {
    matchStage.category = new mongoose.Types.ObjectId(category);
  }

  if (maxTime !== '' && !Number.isNaN(Number(maxTime)) && Number(maxTime) > 0) {
    matchStage.totalTime = { $lte: Number(maxTime) };
  }

  if (['easy', 'medium', 'hard'].includes(difficulty)) {
    matchStage.difficulty = difficulty;
  }

  const ingredientTerms = parseIngredientsQuery(ingredients);

  // Tìm theo nhiều nguyên liệu: dùng $in + Aggregation để xếp món khớp nhiều nhất lên đầu
  if (ingredientTerms.length > 0) {
    const regexPatterns = ingredientTerms.map(
      (term) => new RegExp(escapeRegex(term.normalized), 'i')
    );
    matchStage['ingredients.searchKey'] = { $in: regexPatterns };

    const rawTerms = ingredientTerms.map((t) => t.raw);
    const matchedExprs = ingredientTerms.map((term) => ({
      $cond: [
        {
          $gt: [
            {
              $size: {
                $filter: {
                  input: '$ingredients',
                  as: 'ing',
                  cond: {
                    $regexMatch: {
                      input: { $ifNull: ['$$ing.searchKey', ''] },
                      regex: escapeRegex(term.normalized),
                      options: 'i',
                    },
                  },
                },
              },
            },
            0,
          ],
        },
        term.raw,
        null,
      ],
    }));

    const pipeline = [
      { $match: matchStage },
      {
        $addFields: {
          matchedIngredients: {
            $filter: {
              input: matchedExprs,
              as: 'm',
              cond: { $ne: ['$$m', null] },
            },
          },
        },
      },
      {
        $addFields: {
          matchCount: { $size: '$matchedIngredients' },
          totalQueryIngredients: ingredientTerms.length,
          matchRatio: {
            $round: [
              { $divide: [{ $size: '$matchedIngredients' }, ingredientTerms.length] },
              2,
            ],
          },
          missingIngredients: {
            $setDifference: [rawTerms, '$matchedIngredients'],
          },
        },
      },
      { $sort: { matchCount: -1, matchRatio: -1, averageRating: -1, createdAt: -1 } },
      {
        $facet: {
          items: [
            { $skip: skip },
            { $limit: limitNum },
            {
              $lookup: {
                from: 'categories',
                localField: 'category',
                foreignField: '_id',
                as: 'category',
              },
            },
            { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } },
            {
              $lookup: {
                from: 'users',
                localField: 'author',
                foreignField: '_id',
                as: 'author',
              },
            },
            { $unwind: { path: '$author', preserveNullAndEmptyArrays: true } },
            {
              $project: {
                title: 1,
                description: 1,
                imageUrl: 1,
                prepTime: 1,
                cookTime: 1,
                totalTime: 1,
                servings: 1,
                difficulty: 1,
                averageRating: 1,
                reviewCount: 1,
                status: 1,
                createdAt: 1,
                matchedIngredients: 1,
                missingIngredients: 1,
                matchCount: 1,
                totalQueryIngredients: 1,
                matchRatio: 1,
                'category._id': 1,
                'category.name': 1,
                'category.slug': 1,
                'author._id': 1,
                'author.name': 1,
                'author.avatar': 1,
              },
            },
          ],
          totalCount: [{ $count: 'count' }],
        },
      },
    ];

    const [result] = await Recipe.aggregate(pipeline);
    const total = result?.totalCount?.[0]?.count || 0;

    return res.status(200).json({
      success: true,
      data: result?.items || [],
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
      meta: {
        searchedIngredients: rawTerms,
      },
    });
  }

  let sortOption = { createdAt: -1 };
  if (sort === 'rating') sortOption = { averageRating: -1, reviewCount: -1, createdAt: -1 };
  if (sort === 'fastest') sortOption = { totalTime: 1, averageRating: -1 };

  const [items, total] = await Promise.all([
    Recipe.find(matchStage)
      .select(
        'title description imageUrl category author prepTime cookTime totalTime servings difficulty averageRating reviewCount status createdAt'
      )
      .populate('category', 'name slug')
      .populate('author', 'name avatar')
      .sort(sortOption)
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Recipe.countDocuments(matchStage),
  ]);

  return res.status(200).json({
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

export const getTopRatedRecipes = asyncHandler(async (req, res) => {
  const limitNum = Math.min(20, Math.max(1, parseInt(req.query.limit, 10) || 10));

  const topRecipes = await Recipe.aggregate([
    { $match: { status: 'approved' } },
    {
      $lookup: {
        from: 'reviews',
        let: { recipeId: '$_id' },
        pipeline: [
          {
            $match: {
              $expr: {
                $and: [
                  { $eq: ['$recipe', '$$recipeId'] },
                  { $eq: ['$isHidden', false] },
                ],
              },
            },
          },
        ],
        as: 'visibleReviews',
      },
    },
    {
      $addFields: {
        computedReviewCount: { $size: '$visibleReviews' },
        computedAverageRating: {
          $cond: [
            { $gt: [{ $size: '$visibleReviews' }, 0] },
            { $round: [{ $avg: '$visibleReviews.rating' }, 2] },
            0,
          ],
        },
      },
    },
    { $sort: { computedAverageRating: -1, computedReviewCount: -1, createdAt: -1 } },
    { $limit: limitNum },
    {
      $lookup: {
        from: 'categories',
        localField: 'category',
        foreignField: '_id',
        as: 'category',
      },
    },
    { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } },
    {
      $lookup: {
        from: 'users',
        localField: 'author',
        foreignField: '_id',
        as: 'author',
      },
    },
    { $unwind: { path: '$author', preserveNullAndEmptyArrays: true } },
    {
      $project: {
        title: 1,
        imageUrl: 1,
        totalTime: 1,
        difficulty: 1,
        averageRating: '$computedAverageRating',
        reviewCount: '$computedReviewCount',
        'category._id': 1,
        'category.name': 1,
        'author._id': 1,
        'author.name': 1,
      },
    },
  ]);

  res.status(200).json({
    success: true,
    data: topRecipes,
  });
});

export const getMyRecipes = asyncHandler(async (req, res) => {
  const { status = 'all', page = '1', limit = '10' } = req.query;
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
  const skip = (pageNum - 1) * limitNum;

  const filter = { author: req.user._id };
  if (['pending', 'approved', 'rejected'].includes(status)) {
    filter.status = status;
  }

  const [items, total] = await Promise.all([
    Recipe.find(filter)
      .populate('category', 'name slug')
      .sort({ updatedAt: -1 })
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

export const getRecipeById = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return next(new AppError('Mã công thức không hợp lệ', 400));
  }

  const recipe = await Recipe.findById(id)
    .populate('category', 'name slug')
    .populate('author', 'name avatar')
    .lean();

  if (!recipe) {
    return next(new AppError('Không tìm thấy công thức', 404));
  }

  const isAdmin = req.user?.role === 'admin';
  const isOwner = req.user && recipe.author?._id?.toString() === req.user._id.toString();

  if (recipe.status !== 'approved' && !isAdmin && !isOwner) {
    return next(new AppError('Công thức này chưa được công khai', 403));
  }

  return res.status(200).json({
    success: true,
    data: recipe,
  });
});

export const createRecipe = asyncHandler(async (req, res, next) => {
  const {
    title,
    description,
    imageUrl,
    category,
    prepTime,
    cookTime,
    servings,
    difficulty,
    ingredients,
    steps,
  } = req.body;

  const categoryExists = await Category.findById(category);
  if (!categoryExists) {
    return next(new AppError('Loại món ăn không tồn tại', 400));
  }

  const status = req.user.role === 'admin' ? 'approved' : 'pending';

  const recipe = await Recipe.create({
    title,
    description,
    imageUrl: imageUrl?.trim() || '/images/default-recipe.svg',
    category,
    author: req.user._id,
    prepTime: Number(prepTime),
    cookTime: Number(cookTime),
    servings: Number(servings),
    difficulty,
    ingredients,
    steps,
    status,
  });

  const populated = await Recipe.findById(recipe._id)
    .populate('category', 'name slug')
    .populate('author', 'name avatar');

  return res.status(201).json({
    success: true,
    message:
      status === 'approved'
        ? 'Đăng công thức thành công'
        : 'Đã gửi công thức, vui lòng chờ quản trị viên duyệt',
    data: populated,
  });
});

export const updateRecipe = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return next(new AppError('Mã công thức không hợp lệ', 400));
  }

  const recipe = await Recipe.findById(id);
  if (!recipe) {
    return next(new AppError('Không tìm thấy công thức', 404));
  }

  const isAdmin = req.user.role === 'admin';
  const isOwner = recipe.author.toString() === req.user._id.toString();
  if (!isAdmin && !isOwner) {
    return next(new AppError('Bạn không có quyền sửa công thức này', 403));
  }

  const {
    title,
    description,
    imageUrl,
    category,
    prepTime,
    cookTime,
    servings,
    difficulty,
    ingredients,
    steps,
  } = req.body;

  if (category) {
    const categoryExists = await Category.findById(category);
    if (!categoryExists) {
      return next(new AppError('Loại món ăn không tồn tại', 400));
    }
    recipe.category = category;
  }

  if (title !== undefined) recipe.title = title;
  if (description !== undefined) recipe.description = description;
  if (imageUrl !== undefined) recipe.imageUrl = imageUrl.trim() || '/images/default-recipe.svg';
  if (prepTime !== undefined) recipe.prepTime = Number(prepTime);
  if (cookTime !== undefined) recipe.cookTime = Number(cookTime);
  if (servings !== undefined) recipe.servings = Number(servings);
  if (difficulty !== undefined) recipe.difficulty = difficulty;
  if (ingredients !== undefined) recipe.ingredients = ingredients;
  if (steps !== undefined) recipe.steps = steps;

  // Thành viên sửa công thức bị từ chối thì gửi lại chờ duyệt
  if (!isAdmin && recipe.status === 'rejected') {
    recipe.status = 'pending';
    recipe.rejectionReason = '';
  }

  await recipe.save();

  const updated = await Recipe.findById(recipe._id)
    .populate('category', 'name slug')
    .populate('author', 'name avatar');

  return res.status(200).json({
    success: true,
    message: 'Cập nhật công thức thành công',
    data: updated,
  });
});

export const deleteRecipe = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return next(new AppError('Mã công thức không hợp lệ', 400));
  }

  const recipe = await Recipe.findById(id);
  if (!recipe) {
    return next(new AppError('Không tìm thấy công thức', 404));
  }

  const isAdmin = req.user.role === 'admin';
  const isOwner = recipe.author.toString() === req.user._id.toString();
  if (!isAdmin && !isOwner) {
    return next(new AppError('Bạn không có quyền xóa công thức này', 403));
  }

  const candidateUploadUrls = [
    recipe.imageUrl,
    ...(Array.isArray(recipe.steps) ? recipe.steps.map((step) => step.imageUrl) : []),
  ].filter((url) => typeof url === 'string' && url.startsWith('/uploads/'));
  const uniqueUploadUrls = [...new Set(candidateUploadUrls)];

  await Promise.all([
    Review.deleteMany({ recipe: recipe._id }),
    Favorite.deleteMany({ recipe: recipe._id }),
    MealPlan.updateMany({}, { $pull: { slots: { recipe: recipe._id } } }),
    recipe.deleteOne(),
  ]);

  // Dọn ảnh cục bộ không còn công thức nào tham chiếu
  await Promise.all(
    uniqueUploadUrls.map(async (url) => {
      const stillUsed = await Recipe.exists({
        $or: [{ imageUrl: url }, { 'steps.imageUrl': url }],
      });
      if (!stillUsed) {
        await removeLocalUploadByUrl(url);
      }
    })
  );

  return res.status(200).json({
    success: true,
    message: 'Đã xóa công thức thành công',
  });
});
