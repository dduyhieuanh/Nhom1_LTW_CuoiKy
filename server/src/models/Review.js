import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema(
  {
    recipe: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Recipe',
      required: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    rating: {
      type: Number,
      required: [true, 'Vui lòng chọn số sao từ 1 đến 5'],
      min: [1, 'Đánh giá thấp nhất là 1 sao'],
      max: [5, 'Đánh giá cao nhất là 5 sao'],
    },
    comment: {
      type: String,
      required: [true, 'Vui lòng nhập nội dung bình luận'],
      trim: true,
      minlength: [3, 'Bình luận ít nhất 3 ký tự'],
      maxlength: [800, 'Bình luận tối đa 800 ký tự'],
    },
    isHidden: {
      type: Boolean,
      default: false,
      index: true,
    },
    hiddenReason: {
      type: String,
      trim: true,
      maxlength: [200, 'Lý do ẩn tối đa 200 ký tự'],
      default: '',
    },
  },
  { timestamps: true }
);

// Mỗi người chỉ đánh giá 1 lần trên mỗi món
reviewSchema.index({ recipe: 1, user: 1 }, { unique: true });

reviewSchema.statics.recalculateRecipeRating = async function recalculate(recipeId) {
  const objectId = new mongoose.Types.ObjectId(recipeId);
  const stats = await this.aggregate([
    { $match: { recipe: objectId, isHidden: false } },
    {
      $group: {
        _id: '$recipe',
        averageRating: { $avg: '$rating' },
        reviewCount: { $sum: 1 },
      },
    },
  ]);

  const Recipe = mongoose.model('Recipe');
  if (stats.length > 0) {
    await Recipe.findByIdAndUpdate(objectId, {
      averageRating: Math.round(stats[0].averageRating * 10) / 10,
      reviewCount: stats[0].reviewCount,
    });
  } else {
    await Recipe.findByIdAndUpdate(objectId, {
      averageRating: 0,
      reviewCount: 0,
    });
  }
};

const Review = mongoose.model('Review', reviewSchema);
export default Review;
