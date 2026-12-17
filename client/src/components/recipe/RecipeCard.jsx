import { Link } from 'react-router-dom';
import { Clock, Heart, Star, Users, CheckCircle2 } from 'lucide-react';
import Badge from '../ui/Badge';
import { DIFFICULTY_META } from '../../utils/constants';
import { formatTime, getImageUrl } from '../../utils/formatters';

const RecipeCard = ({
  recipe,
  isFavorite = false,
  onToggleFavorite = null,
  showFavoriteButton = true,
}) => {
  const diffMeta = DIFFICULTY_META[recipe.difficulty] || DIFFICULTY_META.easy;
  const hasIngredientMatch = typeof recipe.matchCount === 'number' && recipe.totalQueryIngredients > 0;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
      <div className="relative aspect-[16/10] overflow-hidden bg-stone-100 dark:bg-slate-800">
        <Link to={`/recipes/${recipe._id}`} className="block h-full w-full">
          <img
            src={getImageUrl(recipe.imageUrl)}
            alt={recipe.title}
            loading="lazy"
            onError={(e) => {
              e.currentTarget.src = '/images/default-recipe.svg';
            }}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        </Link>

        {showFavoriteButton && onToggleFavorite && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              onToggleFavorite(recipe);
            }}
            aria-label={isFavorite ? 'Bỏ khỏi yêu thích' : 'Lưu vào yêu thích'}
            aria-pressed={isFavorite}
            className={`absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 shadow-sm backdrop-blur-sm transition-transform hover:scale-110 dark:bg-slate-900/85 ${
              isFavorite ? 'text-red-500' : 'text-stone-600 dark:text-slate-300'
            }`}
          >
            <Heart className={`h-4 w-4 ${isFavorite ? 'fill-red-500' : ''}`} />
          </button>
        )}

        {hasIngredientMatch && (
          <div className="absolute left-3 top-3">
            <Badge variant="success" className="shadow-sm">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Khớp {recipe.matchCount}/{recipe.totalQueryIngredients} nguyên liệu
            </Badge>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          {recipe.category?.name && (
            <Badge variant="brand">{recipe.category.name}</Badge>
          )}
          <Badge variant={diffMeta.variant}>{diffMeta.label}</Badge>
        </div>

        <Link to={`/recipes/${recipe._id}`} className="block">
          <h3 className="line-clamp-1 text-base font-bold text-stone-900 transition-colors group-hover:text-brand-600 dark:text-white dark:group-hover:text-brand-500">
            {recipe.title}
          </h3>
        </Link>

        <p className="mt-1.5 line-clamp-2 flex-1 text-sm text-stone-600 dark:text-slate-400">
          {recipe.description}
        </p>

        {hasIngredientMatch && recipe.matchedIngredients?.length > 0 && (
          <div className="mt-2.5 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
            <strong>Có sẵn:</strong> {recipe.matchedIngredients.join(', ')}
            {recipe.missingIngredients?.length > 0 && (
              <span className="block text-stone-500 dark:text-slate-400">
                Thiếu: {recipe.missingIngredients.join(', ')}
              </span>
            )}
          </div>
        )}

        <div className="mt-4 flex items-center justify-between border-t border-stone-100 pt-3 text-xs text-stone-500 dark:border-slate-800 dark:text-slate-400">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {formatTime(recipe.totalTime)}
            </span>
            <span className="inline-flex items-center gap-1">
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              {recipe.servings} người
            </span>
          </div>

          <span className="inline-flex items-center gap-1 font-semibold text-stone-800 dark:text-slate-200">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
            {recipe.averageRating > 0 ? recipe.averageRating.toFixed(1) : 'Mới'}
            {recipe.reviewCount > 0 && (
              <span className="font-normal text-stone-400">({recipe.reviewCount})</span>
            )}
          </span>
        </div>
      </div>
    </article>
  );
};

export default RecipeCard;
