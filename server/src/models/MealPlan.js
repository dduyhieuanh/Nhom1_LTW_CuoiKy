import mongoose from 'mongoose';

const slotSubSchema = new mongoose.Schema(
  {
    dayOfWeek: {
      type: Number,
      required: true,
      min: 0,
      max: 6, // 0 = Thứ 2, ..., 6 = Chủ nhật
    },
    mealType: {
      type: String,
      required: true,
      enum: ['breakfast', 'lunch', 'dinner'],
    },
    recipe: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Recipe',
      required: true,
    },
  },
  { _id: false }
);

const mealPlanSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    weekStart: {
      type: String,
      required: true,
      match: [/^\d{4}-\d{2}-\d{2}$/, 'weekStart phải có định dạng YYYY-MM-DD'],
    },
    slots: {
      type: [slotSubSchema],
      default: [],
    },
  },
  { timestamps: true }
);

mealPlanSchema.index({ user: 1, weekStart: 1 }, { unique: true });

const MealPlan = mongoose.model('MealPlan', mealPlanSchema);
export default MealPlan;
