import { Star } from 'lucide-react';

const StarRating = ({
  value = 0,
  onChange = null,
  size = 'md',
  readonly = false,
  label = 'Đánh giá số sao',
}) => {
  const iconSize = size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-6 w-6' : 'h-5 w-5';
  const stars = [1, 2, 3, 4, 5];

  return (
    <div
      className="inline-flex items-center gap-0.5"
      role={readonly ? 'img' : 'radiogroup'}
      aria-label={`${label}: ${value} trên 5 sao`}
    >
      {stars.map((star) => {
        const filled = star <= Math.round(value);
        if (readonly || !onChange) {
          return (
            <Star
              key={star}
              className={`${iconSize} ${
                filled
                  ? 'fill-amber-400 text-amber-400'
                  : 'text-stone-300 dark:text-slate-600'
              }`}
              aria-hidden="true"
            />
          );
        }
        return (
          <button
            key={star}
            type="button"
            role="radio"
            aria-checked={star === value}
            aria-label={`${star} sao`}
            onClick={() => onChange(star)}
            className="rounded p-0.5 transition-transform hover:scale-110"
          >
            <Star
              className={`${iconSize} ${
                star <= value
                  ? 'fill-amber-400 text-amber-400'
                  : 'text-stone-300 hover:text-amber-300 dark:text-slate-600'
              }`}
            />
          </button>
        );
      })}
    </div>
  );
};

export default StarRating;
