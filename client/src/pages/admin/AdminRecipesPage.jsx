import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, X, Eye } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import { adminService } from '../../services/adminService';
import { useToast } from '../../context/ToastContext';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import EmptyState from '../../components/ui/EmptyState';
import Pagination from '../../components/ui/Pagination';
import Modal from '../../components/ui/Modal';
import Textarea from '../../components/ui/Textarea';
import { STATUS_META } from '../../utils/constants';
import { formatDate, getImageUrl, extractErrorMessage } from '../../utils/formatters';

const FILTER_TABS = [
  { value: 'pending', label: 'Chờ duyệt' },
  { value: 'approved', label: 'Đã duyệt' },
  { value: 'rejected', label: 'Từ chối' },
  { value: 'all', label: 'Tất cả' },
];

const AdminRecipesPage = () => {
  const { showToast } = useToast();
  const [status, setStatus] = useState('pending');
  const [page, setPage] = useState(1);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [actingId, setActingId] = useState(null);

  const { data: res, loading, refetch } = useFetch('/admin/recipes', {
    params: { status, page, limit: 12 },
  });

  const recipes = res?.data || [];
  const pagination = res?.pagination || { page: 1, totalPages: 1, total: 0 };

  const handleApprove = async (recipe) => {
    setActingId(recipe._id);
    try {
      await adminService.updateRecipeStatus(recipe._id, { status: 'approved' });
      showToast(`Đã duyệt công thức "${recipe.title}"`, 'success');
      refetch();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setActingId(null);
    }
  };

  const handleConfirmReject = async (e) => {
    e.preventDefault();
    if (!rejectTarget) return;
    setActingId(rejectTarget._id);
    try {
      await adminService.updateRecipeStatus(rejectTarget._id, {
        status: 'rejected',
        rejectionReason: rejectReason.trim(),
      });
      showToast(`Đã từ chối công thức "${rejectTarget.title}"`, 'info');
      setRejectTarget(null);
      setRejectReason('');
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
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => {
                setStatus(tab.value);
                setPage(1);
              }}
              className={`rounded-xl px-4 py-2 text-sm font-medium transition-colors ${
                status === tab.value
                  ? 'bg-stone-900 text-white dark:bg-brand-600'
                  : 'border border-stone-200 bg-white text-stone-700 hover:bg-stone-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <span className="text-sm text-stone-500 dark:text-slate-400">
          Tổng: {pagination.total} công thức
        </span>
      </div>

      {loading ? (
        <LoadingSpinner label="Đang tải danh sách duyệt..." />
      ) : recipes.length === 0 ? (
        <EmptyState
          title="Không có công thức nào trong mục này"
          description="Khi thành viên gửi món mới, danh sách chờ duyệt sẽ xuất hiện tại đây."
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <table className="w-full min-w-[700px] divide-y divide-stone-200 text-left text-sm dark:divide-slate-800">
            <thead className="bg-stone-50 text-xs uppercase text-stone-500 dark:bg-slate-800/70 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3 font-semibold">Công thức</th>
                <th className="px-4 py-3 font-semibold">Tác giả</th>
                <th className="px-4 py-3 font-semibold">Loại món</th>
                <th className="px-4 py-3 font-semibold">Ngày gửi</th>
                <th className="px-4 py-3 font-semibold">Trạng thái</th>
                <th className="px-4 py-3 text-right font-semibold">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-slate-800">
              {recipes.map((recipe) => {
                const stMeta = STATUS_META[recipe.status] || STATUS_META.pending;
                return (
                  <tr key={recipe._id} className="hover:bg-stone-50/70 dark:hover:bg-slate-800/30">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={getImageUrl(recipe.imageUrl)}
                          alt={recipe.title}
                          className="h-12 w-16 rounded-lg object-cover shrink-0"
                        />
                        <span className="font-semibold text-stone-900 dark:text-white">
                          {recipe.title}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-stone-600 dark:text-slate-300">
                      {recipe.author?.name || 'Ẩn danh'}
                    </td>
                    <td className="px-4 py-3 text-stone-600 dark:text-slate-300">
                      {recipe.category?.name || '—'}
                    </td>
                    <td className="px-4 py-3 text-stone-500 dark:text-slate-400">
                      {formatDate(recipe.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={stMeta.variant}>{stMeta.label}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <Link to={`/recipes/${recipe._id}`}>
                          <Button variant="ghost" size="sm" aria-label="Xem chi tiết">
                            <Eye className="h-4 w-4" />
                          </Button>
                        </Link>
                        {recipe.status !== 'approved' && (
                          <Button
                            variant="success"
                            size="sm"
                            loading={actingId === recipe._id}
                            onClick={() => handleApprove(recipe)}
                          >
                            <Check className="h-4 w-4" />
                            Duyệt
                          </Button>
                        )}
                        {recipe.status !== 'rejected' && (
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={() => {
                              setRejectTarget(recipe);
                              setRejectReason(recipe.rejectionReason || '');
                            }}
                          >
                            <X className="h-4 w-4" />
                            Từ chối
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Pagination
        page={pagination.page}
        totalPages={pagination.totalPages}
        onPageChange={setPage}
      />

      <Modal
        isOpen={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title={`Từ chối: ${rejectTarget?.title || ''}`}
        size="sm"
      >
        <form onSubmit={handleConfirmReject} className="space-y-4">
          <Textarea
            id="reject-reason"
            name="rejectionReason"
            label="Lý do từ chối (hiển thị cho tác giả)"
            rows={3}
            placeholder="VD: Thiếu định lượng nguyên liệu hoặc mô tả bước làm chưa rõ..."
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRejectTarget(null)}>
              Hủy
            </Button>
            <Button
              type="submit"
              variant="danger"
              loading={actingId === rejectTarget?._id}
            >
              Xác nhận từ chối
            </Button>
          </div>
        </form>
      </Modal>
    </section>
  );
};

export default AdminRecipesPage;
