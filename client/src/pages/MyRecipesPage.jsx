import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Edit2, Trash2, Clock, BookOpen } from 'lucide-react';
import useFetch from '../hooks/useFetch';
import { recipeService } from '../services/recipeService';
import { useToast } from '../context/ToastContext';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import EmptyState from '../components/ui/EmptyState';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import Pagination from '../components/ui/Pagination';
import { STATUS_META, DIFFICULTY_META } from '../utils/constants';
import { formatTime, getImageUrl, extractErrorMessage } from '../utils/formatters';

const STATUS_TABS = [
  { value: 'all', label: 'Tất cả' },
  { value: 'approved', label: 'Đã duyệt' },
  { value: 'pending', label: 'Chờ duyệt' },
  { value: 'rejected', label: 'Từ chối' },
];

const MyRecipesPage = () => {
  const { showToast } = useToast();
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const { data: res, loading, refetch } = useFetch('/recipes/my', {
    params: { status, page, limit: 10 },
  });

  const recipes = res?.data || [];
  const pagination = res?.pagination || { page: 1, totalPages: 1, total: 0 };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await recipeService.remove(deleteTarget._id);
      showToast('Đã xóa công thức', 'success');
      setDeleteTarget(null);
      refetch();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-stone-900 dark:text-white">
            Công thức của tôi ({pagination.total})
          </h1>
          <p className="mt-1 text-sm text-stone-500 dark:text-slate-400">
            Quản lý, chỉnh sửa và theo dõi trạng thái duyệt các món ăn bạn đã chia sẻ.
          </p>
        </div>
        <Link to="/recipes/new">
          <Button>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Đăng công thức mới
          </Button>
        </Link>
      </div>

      <div className="flex flex-wrap gap-2">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => {
              setStatus(tab.value);
              setPage(1);
            }}
            className={`rounded-xl px-4 py-2 text-sm font-medium transition-colors ${
              status === tab.value
                ? 'bg-brand-600 text-white shadow-sm'
                : 'border border-stone-200 bg-white text-stone-700 hover:bg-stone-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner label="Đang tải công thức của bạn..." />
      ) : recipes.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="Chưa có công thức nào"
          description="Hãy chia sẻ món ăn sở trường của bạn với cộng đồng!"
          action={
            <Link to="/recipes/new">
              <Button>Đăng món đầu tiên</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {recipes.map((recipe) => {
            const stMeta = STATUS_META[recipe.status] || STATUS_META.pending;
            const diffMeta = DIFFICULTY_META[recipe.difficulty] || DIFFICULTY_META.easy;
            return (
              <article
                key={recipe._id}
                className="flex flex-col gap-4 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900"
              >
                <img
                  src={getImageUrl(recipe.imageUrl)}
                  alt={recipe.title}
                  onError={(e) => {
                    e.currentTarget.src = '/images/default-recipe.svg';
                  }}
                  className="h-28 w-full rounded-xl object-cover sm:h-24 sm:w-36 shrink-0"
                />

                <div className="min-w-0 flex-1">
                  <div className="mb-1.5 flex flex-wrap items-center gap-2">
                    <Badge variant={stMeta.variant}>{stMeta.label}</Badge>
                    {recipe.category?.name && (
                      <Badge variant="brand">{recipe.category.name}</Badge>
                    )}
                    <Badge variant={diffMeta.variant}>{diffMeta.label}</Badge>
                  </div>
                  <Link
                    to={`/recipes/${recipe._id}`}
                    className="block truncate text-base font-bold text-stone-900 hover:text-brand-600 dark:text-white"
                  >
                    {recipe.title}
                  </Link>
                  <p className="mt-1 inline-flex items-center gap-1 text-xs text-stone-500 dark:text-slate-400">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    {formatTime(recipe.totalTime)}
                  </p>
                  {recipe.status === 'rejected' && recipe.rejectionReason && (
                    <p className="mt-1.5 text-xs text-red-600 dark:text-red-400">
                      Lý do từ chối: {recipe.rejectionReason}
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <Link to={`/recipes/${recipe._id}/edit`}>
                    <Button variant="outline" size="sm">
                      <Edit2 className="h-4 w-4" aria-hidden="true" />
                      Sửa
                    </Button>
                  </Link>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => setDeleteTarget(recipe)}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    Xóa
                  </Button>
                </div>
              </article>
            );
          })}
          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={setPage}
          />
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Xóa công thức"
        message={`Bạn chắc chắn muốn xóa "${deleteTarget?.title}"?`}
        confirmLabel="Xóa"
        loading={deleting}
      />
    </div>
  );
};

export default MyRecipesPage;
