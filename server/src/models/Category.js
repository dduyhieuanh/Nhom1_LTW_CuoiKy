import mongoose from 'mongoose';
import { createSlug } from '../utils/normalize.js';

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Vui lòng nhập tên loại món'],
      unique: true,
      trim: true,
      minlength: [2, 'Tên loại món ít nhất 2 ký tự'],
      maxlength: [60, 'Tên loại món tối đa 60 ký tự'],
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: [250, 'Mô tả tối đa 250 ký tự'],
      default: '',
    },
  },
  { timestamps: true }
);

categorySchema.pre('validate', function setSlug(next) {
  if (this.name && (this.isModified('name') || !this.slug)) {
    this.slug = createSlug(this.name);
  }
  return next();
});

const Category = mongoose.model('Category', categorySchema);
export default Category;
