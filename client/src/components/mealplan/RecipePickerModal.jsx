import { useState, useEffect } from 'react';
import { Search, Clock } from 'lucide-react';
import Modal from '../ui/Modal';
import LoadingSpinner from '../ui/LoadingSpinner';
import { recipeService } from '../../services/recipeService';
import useDebounce from '../../hooks/useDebounce';
import { formatTime, getImageUrl } from '../../utils/formatters';

const RecipePickerModal = ({ isOpen, onClose, title, onSelect }) => {
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebounce(query, 300);
  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return undefined;
    const controller = new AbortController();

    const load = async () => {
      setLoading(true);
      try {
        const res = await recipeService.getAll(
          { q: debouncedQuery, limit: 24 },
          controller.signal
        );
        setRecipes(res.data || []);
      } catch {
        // Bỏ qua nếu bị hủy request
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    load();
    return () => controller.abort();
  }, [isOpen, debouncedQuery]);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} size="md">
      <div className="mb-4">
        <label htmlFor="picker-search" className="sr-only">
          Tìm công thức
        </label>
        <div className="relative">
          <Search
            className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400"
            aria-hidden="true"
          />
          <input
            id="picker-search"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm món để thêm vào thực đơn..."
            className="w-full rounded-xl border border-stone-300 bg-white py-2.5 pl-10 pr-4 text-sm text-stone-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Đang tìm công thức..." />
      ) : recipes.length === 0 ? (
        <p className="py-8 text-center text-sm text-stone-500 dark:text-slate-400">
          Không tìm thấy công thức phù hợp.
        </p>
      ) : (
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {recipes.map((recipe) => (
            <li key={recipe._id}>
              <button
                type="button"
                onClick={() => onSelect(recipe)}
                className="flex w-full items-center gap-3 rounded-xl border border-stone-200 p-2 text-left transition-colors hover:border-brand-400 hover:bg-brand-50/50 dark:border-slate-700 dark:hover:border-brand-600 dark:hover:bg-slate-800"
              >
                <img
                  src={getImageUrl(recipe.imageUrl)}
                  alt={recipe.title}
                  onError={(e) => {
                    e.currentTarget.src = '/images/default-recipe.svg';
                  }}
                  className="h-14 w-16 shrink-0 rounded-lg object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-stone-900 dark:text-white">
                    {recipe.title}
                  </p>
                  <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-stone-500 dark:text-slate-400">
                    <Clock className="h-3 w-3" />
                    {formatTime(recipe.totalTime)}
                  </p>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
};

export default RecipePickerModal;
