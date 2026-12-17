import { useEffect, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { fetchFavorites, toggleFavorite } from '../store/slices/favoritesSlice';
import { useToast } from '../context/ToastContext';
import RecipeGrid from '../components/recipe/RecipeGrid';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import EmptyState from '../components/ui/EmptyState';
import Button from '../components/ui/Button';

const FavoritesPage = () => {
  const dispatch = useDispatch();
  const { showToast } = useToast();
  const { items, ids, loading } = useSelector((state) => state.favorites);

  useEffect(() => {
    dispatch(fetchFavorites());
  }, [dispatch]);

  const handleToggleFavorite = useCallback(
    async (recipe) => {
      const action = await dispatch(toggleFavorite(recipe));
      if (toggleFavorite.fulfilled.match(action)) {
        showToast(`Đã bỏ "${recipe.title}" khỏi danh sách yêu thích`, 'info');
      }
    },
    [dispatch, showToast]
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-stone-900 dark:text-white">
          Món ăn yêu thích ({items.length})
        </h1>
        <p className="mt-1 text-sm text-stone-500 dark:text-slate-400">
          Bộ sưu tập các công thức bạn đã lưu để nấu lại bất cứ lúc nào.
        </p>
      </div>

      {loading ? (
        <LoadingSpinner label="Đang tải danh sách yêu thích..." />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="Chưa có món yêu thích nào"
          description="Nhấn biểu tượng trái tim trên các công thức để lưu vào đây."
          action={
            <Link to="/">
              <Button>Khám phá công thức</Button>
            </Link>
          }
        />
      ) : (
        <RecipeGrid
          recipes={items}
          favoriteIds={ids}
          onToggleFavorite={handleToggleFavorite}
        />
      )}
    </div>
  );
};

export default FavoritesPage;
