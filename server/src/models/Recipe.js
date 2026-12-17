import mongoose from 'mongoose';
import { normalizeText, normalizeUnit } from '../utils/normalize.js';

const ingredientSubSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Tên nguyên liệu không được để trống'],
      trim: true,
      maxlength: [100, 'Tên nguyên liệu tối đa 100 ký tự'],
    },
    searchKey: {
      type: String,
      trim: true,
    },
    quantity: {
      type: Number,
      required: [true, 'Số lượng nguyên liệu không được để trống'],
      min: [0.01, 'Số lượng phải lớn hơn 0'],
    },
    unit: {
      type: String,
      required: [true, 'Đơn vị nguyên liệu không được để trống'],
      trim: true,
      maxlength: [30, 'Đơn vị tối đa 30 ký tự'],
    },
    normalizedUnit: {
      type: String,
      trim: true,
    },
    note: {
      type: String,
      trim: true,
      maxlength: [120, 'Ghi chú tối đa 120 ký tự'],
      default: '',
    },
  },
  { _id: false }
);

const stepSubSchema = new mongoose.Schema(
  {
    order: {
      type: Number,
      required: true,
      min: 1,
    },
    instruction: {
      type: String,
      required: [true, 'Nội dung bước làm không được để trống'],
      trim: true,
      maxlength: [1000, 'Nội dung bước làm tối đa 1000 ký tự'],
    },
    imageUrl: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { _id: false }
);

const recipeSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Vui lòng nhập tên công thức'],
      trim: true,
      minlength: [3, 'Tên công thức ít nhất 3 ký tự'],
      maxlength: [120, 'Tên công thức tối đa 120 ký tự'],
    },
    searchTitle: {
      type: String,
      trim: true,
      index: true,
    },
    description: {
      type: String,
      required: [true, 'Vui lòng nhập mô tả ngắn'],
      trim: true,
      minlength: [10, 'Mô tả ít nhất 10 ký tự'],
      maxlength: [600, 'Mô tả tối đa 600 ký tự'],
    },
    imageUrl: {
      type: String,
      trim: true,
      default: '/images/default-recipe.svg',
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Vui lòng chọn loại món'],
      index: true,
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    prepTime: {
      type: Number,
      required: [true, 'Vui lòng nhập thời gian chuẩn bị'],
      min: [0, 'Thời gian chuẩn bị không âm'],
      max: [1440, 'Thời gian chuẩn bị không hợp lệ'],
    },
    cookTime: {
      type: Number,
      required: [true, 'Vui lòng nhập thời gian nấu'],
      min: [1, 'Thời gian nấu ít nhất 1 phút'],
      max: [1440, 'Thời gian nấu không hợp lệ'],
    },
    totalTime: {
      type: Number,
      index: true,
    },
    servings: {
      type: Number,
      required: [true, 'Vui lòng nhập khẩu phần'],
      min: [1, 'Khẩu phần ít nhất 1 người'],
      max: [50, 'Khẩu phần tối đa 50 người'],
      default: 2,
    },
    difficulty: {
      type: String,
      enum: ['easy', 'medium', 'hard'],
      default: 'easy',
      index: true,
    },
    ingredients: {
      type: [ingredientSubSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'Công thức cần ít nhất 1 nguyên liệu',
      },
    },
    steps: {
      type: [stepSubSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'Công thức cần ít nhất 1 bước thực hiện',
      },
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
      index: true,
    },
    rejectionReason: {
      type: String,
      trim: true,
      maxlength: [300, 'Lý do từ chối tối đa 300 ký tự'],
      default: '',
    },
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    reviewCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true }
);

recipeSchema.pre('validate', function prepareFields(next) {
  this.totalTime = Number(this.prepTime || 0) + Number(this.cookTime || 0);
  if (this.title) {
    this.searchTitle = normalizeText(this.title);
  }
  if (Array.isArray(this.ingredients)) {
    this.ingredients = this.ingredients.map((item) => ({
      name: item.name?.trim(),
      searchKey: normalizeText(item.name || ''),
      quantity: Number(item.quantity),
      unit: item.unit?.trim(),
      normalizedUnit: normalizeUnit(item.unit || ''),
      note: item.note?.trim() || '',
    }));
  }
  if (Array.isArray(this.steps)) {
    this.steps = this.steps.map((step, index) => ({
      order: index + 1,
      instruction: step.instruction?.trim(),
      imageUrl: step.imageUrl?.trim() || '',
    }));
  }
  return next();
});

recipeSchema.index({ status: 1, category: 1, totalTime: 1, difficulty: 1 });
recipeSchema.index({ 'ingredients.searchKey': 1 });

const Recipe = mongoose.model('Recipe', recipeSchema);
export default Recipe;
