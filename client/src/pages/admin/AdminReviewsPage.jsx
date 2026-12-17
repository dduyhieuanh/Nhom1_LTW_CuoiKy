import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import { reviewService } from '../../services/reviewService';
import { useToast } from '../../context/ToastContext';
import StarRating from '../../components/recipe/StarRating';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import EmptyState from '../../components/ui/EmptyState';
import Pagination from '../../components/ui/Pagination';
import { formatDate, extractErrorMessage } from '../../utils/formatters';

const VISIBILITY_TABS = [
  { value: 'all', label: 'Tất cả' },
  { value: 'visible', label: 'Đang hiển thị' },
  { value: 'hidden', label: 'Đã ẩn' },
];

const AdminReviewsPage = () => {
  const { showToast } = useToast();
  const [visibility, setVisibility] = useState('all');
  const [page, setPage] = useState(1);
  const [actingId, setActingId] = useState(null);

  const { data: res, loading, refetch } = useFetch('/reviews', {
    params: { visibility, page, limit: 15 },
  });

  const reviews = res?.data || [];
  const pagination = res?.pagination || { page: 1, totalPages: 1, total: 0 };

  const handleToggle = async (rev) => {
    setActingId(rev._id);
    try {
      const nextHidden = !rev.isHidden;
      await reviewService.toggleVisibility(rev._id, {
        isHidden: nextHidden,
        hiddenReason: nextHidden ? 'Vi phạm quy chuẩn cộng đồng' : '',
      });
      showToast(
        nextHidden ? 'Đã ẩn bình luận và cập nhật lại điểm món' : 'Đã hiện lại bình luận',
        'success'
      );
      refetch();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setActingId(null);
    }
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {VISIBILITY_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => {
                setVisibility(tab.value);
                setPage(1);
              }}
              className={`rounded-xl px-4 py-2 text-sm font-medium transition-colors ${
                visibility === tab.value
                  ? 'bg-stone-900 text-white dark:bg-brand-600'
                  : 'border border-stone-200 bg-white text-stone-700 hover:bg-stone-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <span className="text-sm text-stone-500 dark:text-slate-400">
          Tổng: {pagination.total} bình luận
        </span>
      </div>

      {loading ? (
        <LoadingSpinner label="Đang tải bình luận..." />
      ) : reviews.length === 0 ? (
        <EmptyState title="Không có bình luận nào" />
      ) : (
        <div className="space-y-3">
          {reviews.map((rev) => (
            <article
              key={rev._id}
              className={`flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-start sm:justify-between ${
                rev.isHidden
                  ? 'border-red-200 bg-red-50/40 dark:border-red-900/60 dark:bg-red-950/20'
                  : 'border-stone-200 bg-white dark:border-slate-800 dark:bg-slate-900'
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-stone-900 dark:text-white">
                    {rev.user?.name || 'Người dùng'}
                  </span>
                  <span className="text-xs text-stone-400">{rev.user?.email}</span>
                  <StarRating value={rev.rating} size="sm" readonly />
                  <span className="text-xs text-stone-400">{formatDate(rev.createdAt)}</span>
                  <Badge variant={rev.isHidden ? 'danger' : 'success'}>
                    {rev.isHidden ? 'Đã ẩn' : 'Hiển thị'}
                  </Badge>
                </div>

                <p className="text-xs text-stone-500 dark:text-slate-400">
                  Món ăn:{' '}
                  <Link
                    to={`/recipes/${rev.recipe?._id}`}
                    className="font-semibold text-brand-600 hover:underline"
                  >
                    {rev.recipe?.title || 'Công thức đã xóa'}
                  </Link>
                </p>

                <p className="text-sm text-stone-700 dark:text-slate-200">{rev.comment}</p>
                {rev.isHidden && rev.hiddenReason && (
                  <p className="text-xs text-red-600 dark:text-red-400">
                    Lý do: {rev.hiddenReason}
                  </p>
                )}
              </div>

              <Button
                variant={rev.isHidden ? 'outline' : 'danger'}
                size="sm"
                loading={actingId === rev._id}
                onClick={() => handleToggle(rev)}
                className="shrink-0"
              >
                {rev.isHidden ? (
                  <>
                    <Eye className="h-4 w-4" /> Hiện lại
                  </>
                ) : (
                  <>
                    <EyeOff className="h-4 w-4" /> Ẩn bình luận
                  </>
                )}
              </Button>
            </article>
          ))}
          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={setPage}
          />
        </div>
      )}
    </section>
  );
};

export default AdminReviewsPage;
