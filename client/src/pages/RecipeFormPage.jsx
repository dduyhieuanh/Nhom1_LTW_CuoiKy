import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import RecipeForm from '../components/recipe/RecipeForm';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import { recipeService } from '../services/recipeService';
import useFetch from '../hooks/useFetch';
import useAuth from '../hooks/useAuth';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage } from '../utils/formatters';

const RecipeFormPage = () => {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();
  const { showToast } = useToast();

  const { data: categoryRes, loading: catLoading } = useFetch('/categories');
  const categories = categoryRes?.data || [];

  const [initialRecipe, setInitialRecipe] = useState(null);
  const [loadingRecipe, setLoadingRecipe] = useState(isEditing);
  const [submitting, setSubmitting] = useState(false);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    if (!isEditing) {
      setInitialRecipe(null);
      setLoadingRecipe(false);
      return undefined;
    }

    let active = true;
    const fetchRecipe = async () => {
      setLoadingRecipe(true);
      setLoadError('');
      try {
        const res = await recipeService.getById(id);
        const rec = res.data;
        if (!isAdmin && rec.author?._id !== user?._id) {
          if (active) setLoadError('Bạn không có quyền chỉnh sửa công thức này.');
          return;
        }
        if (active) setInitialRecipe(rec);
      } catch (err) {
        if (active) setLoadError(extractErrorMessage(err));
      } finally {
        if (active) setLoadingRecipe(false);
      }
    };

    fetchRecipe();
    return () => {
      active = false;
    };
  }, [id, isEditing, isAdmin, user?._id]);

  const handleSubmit = async (payload) => {
    setSubmitting(true);
    try {
      if (isEditing) {
        const res = await recipeService.update(id, payload);
        showToast(res.message || 'Cập nhật công thức thành công', 'success');
        navigate(`/recipes/${res.data._id}`);
      } else {
        const res = await recipeService.create(payload);
        showToast(res.message || 'Đăng công thức thành công', 'success');
        navigate(isAdmin ? `/recipes/${res.data._id}` : '/my-recipes');
      }
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (catLoading || loadingRecipe) {
    return <LoadingSpinner label="Đang chuẩn bị biểu mẫu..." fullHeight />;
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-red-800 dark:border-red-900 dark:bg-red-950/30 dark:text-red-200">
        <p className="font-semibold">{loadError}</p>
        <Link to="/my-recipes" className="mt-4 inline-block text-sm font-medium underline">
          Quay về công thức của tôi
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Link
          to={isEditing ? `/recipes/${id}` : '/my-recipes'}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-brand-600 dark:text-slate-400"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Quay lại
        </Link>
        <h1 className="mt-2 text-2xl font-extrabold text-stone-900 sm:text-3xl dark:text-white">
          {isEditing ? 'Chỉnh sửa công thức' : 'Đăng công thức nấu ăn mới'}
        </h1>
        <p className="mt-1 text-sm text-stone-500 dark:text-slate-400">
          {isAdmin
            ? 'Công thức do quản trị viên đăng sẽ được xuất bản ngay.'
            : 'Công thức mới sẽ được quản trị viên duyệt trước khi hiển thị công khai.'}
        </p>
      </div>

      <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        <RecipeForm
          key={isEditing ? initialRecipe?._id || id : 'new'}
          initialData={initialRecipe}
          categories={categories}
          onSubmit={handleSubmit}
          submitting={submitting}
          submitLabel={isEditing ? 'Lưu thay đổi' : 'Gửi công thức'}
          onCancel={() => navigate(isEditing ? `/recipes/${id}` : '/my-recipes')}
        />
      </section>
    </div>
  );
};

export default RecipeFormPage;
