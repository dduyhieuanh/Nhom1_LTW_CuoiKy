import { useState } from 'react';
import { Plus, Edit2, Trash2 } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import { categoryService } from '../../services/categoryService';
import { useToast } from '../../context/ToastContext';
import Input from '../../components/ui/Input';
import Textarea from '../../components/ui/Textarea';
import Button from '../../components/ui/Button';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { extractErrorMessage } from '../../utils/formatters';

const AdminCategoriesPage = () => {
  const { showToast } = useToast();
  const { data: res, loading, refetch } = useFetch('/categories');
  const categories = res?.data || [];

  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', description: '' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const resetForm = () => {
    setEditing(null);
    setForm({ name: '', description: '' });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || form.name.trim().length < 2) {
      setError('Tên loại món phải có ít nhất 2 ký tự');
      return;
    }

    setSaving(true);
    try {
      if (editing) {
        await categoryService.update(editing._id, form);
        showToast('Đã cập nhật loại món', 'success');
      } else {
        await categoryService.create(form);
        showToast('Đã thêm loại món mới', 'success');
      }
      resetForm();
      refetch();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await categoryService.remove(deleteTarget._id);
      showToast('Đã xóa loại món', 'success');
      setDeleteTarget(null);
      refetch();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <section className="h-fit rounded-2xl border border-stone-200 bg-white p-5 shadow-sm lg:col-span-4 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-4 text-lg font-bold text-stone-900 dark:text-white">
          {editing ? 'Sửa loại món' : 'Thêm loại món mới'}
        </h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            id="cat-name"
            name="name"
            label="Tên loại món"
            required
            placeholder="VD: Món nướng"
            value={form.name}
            onChange={(e) => {
              setForm((prev) => ({ ...prev, name: e.target.value }));
              setError('');
            }}
            error={error}
          />
          <Textarea
            id="cat-desc"
            name="description"
            label="Mô tả ngắn"
            rows={3}
            placeholder="Ghi chú về loại món này..."
            value={form.description}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, description: e.target.value }))
            }
          />
          <div className="flex gap-2">
            {editing && (
              <Button variant="outline" onClick={resetForm} className="flex-1">
                Hủy
              </Button>
            )}
            <Button type="submit" loading={saving} className="flex-1">
              <Plus className="h-4 w-4" />
              {editing ? 'Cập nhật' : 'Thêm mới'}
            </Button>
          </div>
        </form>
      </section>

      <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm lg:col-span-8 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-4 text-lg font-bold text-stone-900 dark:text-white">
          Danh sách loại món ({categories.length})
        </h2>

        {loading ? (
          <LoadingSpinner />
        ) : (
          <ul className="divide-y divide-stone-100 dark:divide-slate-800">
            {categories.map((cat) => (
              <li
                key={cat._id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-stone-900 dark:text-white">
                    {cat.name}{' '}
                    <span className="text-xs font-normal text-stone-400">
                      ({cat.recipeCount || 0} món đã duyệt)
                    </span>
                  </p>
                  {cat.description && (
                    <p className="text-sm text-stone-500 dark:text-slate-400">
                      {cat.description}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setEditing(cat);
                      setForm({ name: cat.name, description: cat.description || '' });
                      setError('');
                    }}
                  >
                    <Edit2 className="h-4 w-4" />
                    Sửa
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => setDeleteTarget(cat)}
                  >
                    <Trash2 className="h-4 w-4" />
                    Xóa
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Xóa loại món"
        message={`Bạn có chắc muốn xóa loại món "${deleteTarget?.name}"? (Hệ thống sẽ chặn nếu còn công thức sử dụng.)`}
        confirmLabel="Xóa"
        loading={deleting}
      />
    </div>
  );
};

export default AdminCategoriesPage;
