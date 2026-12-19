import { useState, useRef, useEffect } from 'react';
import { Upload, AlertCircle, Image as ImageIcon, X, CheckCircle2 } from 'lucide-react';
import Input from '../ui/Input';
import Select from '../ui/Select';
import Textarea from '../ui/Textarea';
import Button from '../ui/Button';
import DynamicIngredientsInput, {
  createEmptyIngredient,
} from './DynamicIngredientsInput';
import DynamicStepsInput, { createEmptyStep } from './DynamicStepsInput';
import { DIFFICULTY_OPTIONS, IMAGE_UPLOAD_CONFIG } from '../../utils/constants';
import { validateRecipeForm, validateImageFile } from '../../utils/validators';
import { uploadService } from '../../services/uploadService';
import { extractErrorMessage, formatFileSize, getImageUrl } from '../../utils/formatters';
import { useToast } from '../../context/ToastContext';

const DEFAULT_UPLOAD_POLICY = {
  allowedMimeTypes: IMAGE_UPLOAD_CONFIG.ALLOWED_MIME_TYPES,
  allowedExtensions: IMAGE_UPLOAD_CONFIG.ALLOWED_EXTENSIONS,
  allowedLabels: IMAGE_UPLOAD_CONFIG.ALLOWED_LABELS,
  maxFileSizeBytes: IMAGE_UPLOAD_CONFIG.MAX_SIZE_BYTES,
  maxFileSizeMB: IMAGE_UPLOAD_CONFIG.MAX_SIZE_MB,
};

const buildInitialState = (initialData) => {
  if (!initialData) {
    return {
      title: '',
      description: '',
      imageUrl: '',
      category: '',
      prepTime: '15',
      cookTime: '20',
      servings: '2',
      difficulty: 'easy',
      ingredients: [createEmptyIngredient()],
      steps: [createEmptyStep()],
    };
  }

  return {
    title: initialData.title || '',
    description: initialData.description || '',
    imageUrl: initialData.imageUrl || '',
    category: initialData.category?._id || initialData.category || '',
    prepTime: String(initialData.prepTime ?? 10),
    cookTime: String(initialData.cookTime ?? 20),
    servings: String(initialData.servings ?? 2),
    difficulty: initialData.difficulty || 'easy',
    ingredients: (initialData.ingredients || []).map((item, idx) => ({
      _uid: `init-ing-${idx}-${Date.now()}`,
      name: item.name || '',
      quantity: String(item.quantity ?? ''),
      unit: item.unit || 'g',
      note: item.note || '',
    })),
    steps: (initialData.steps || []).map((step, idx) => ({
      _uid: `init-step-${idx}-${Date.now()}`,
      instruction: step.instruction || '',
      imageUrl: step.imageUrl || '',
    })),
  };
};

const RecipeForm = ({
  initialData = null,
  categories = [],
  onSubmit,
  submitting = false,
  submitLabel = 'Lưu công thức',
  onCancel,
}) => {
  const { showToast } = useToast();
  const [form, setForm] = useState(() => buildInitialState(initialData));
  const [errors, setErrors] = useState({});
  const [uploadPolicy, setUploadPolicy] = useState(DEFAULT_UPLOAD_POLICY);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState('');
  const [uploadedMeta, setUploadedMeta] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const coverInputRef = useRef(null);
  const errorBannerRef = useRef(null);

  useEffect(() => {
    let active = true;
    uploadService
      .getConfig()
      .then((res) => {
        if (active && res?.data) {
          setUploadPolicy((prev) => ({ ...prev, ...res.data }));
        }
      })
      .catch(() => {
        // Fallback về cấu hình mặc định nếu không gọi được endpoint config
      });
    return () => {
      active = false;
    };
  }, []);

  const categoryOptions = categories.map((cat) => ({
    value: cat._id,
    label: cat.name,
  }));

  const handleFieldChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
    if (field === 'imageUrl') {
      setUploadError('');
    }
  };

  const handleCoverUpload = async (file) => {
    if (!file) return;

    setUploadError('');
    const validationError = validateImageFile(file, uploadPolicy);
    if (validationError) {
      setUploadError(validationError);
      showToast(validationError, 'error');
      if (coverInputRef.current) coverInputRef.current.value = '';
      return;
    }

    setUploadingCover(true);
    setUploadProgress(0);
    try {
      const res = await uploadService.uploadImage(file, {
        onProgress: (percent) => setUploadProgress(percent),
      });
      handleFieldChange('imageUrl', res.data.url);
      setUploadedMeta({
        originalName: res.data.originalName || file.name,
        format: res.data.format || '',
        sizeFormatted: res.data.sizeFormatted || formatFileSize(file.size),
      });
      showToast('Đã tải ảnh đại diện món ăn thành công', 'success');
    } catch (err) {
      const message = extractErrorMessage(err);
      setUploadError(message);
      showToast(message, 'error');
    } finally {
      setUploadingCover(false);
      setUploadProgress(0);
      if (coverInputRef.current) coverInputRef.current.value = '';
    }
  };

  const handleDropCover = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (uploadingCover) return;
    const file = e.dataTransfer?.files?.[0];
    if (file) {
      handleCoverUpload(file);
    }
  };

  const handleClearCover = () => {
    handleFieldChange('imageUrl', '');
    setUploadedMeta(null);
    setUploadError('');
    if (coverInputRef.current) coverInputRef.current.value = '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validateRecipeForm(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      errorBannerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      imageUrl: form.imageUrl.trim() || '/images/default-recipe.svg',
      category: form.category,
      prepTime: Number(form.prepTime),
      cookTime: Number(form.cookTime),
      servings: Number(form.servings),
      difficulty: form.difficulty,
      ingredients: form.ingredients.map(({ name, quantity, unit, note }) => ({
        name: name.trim(),
        quantity: Number(quantity),
        unit: unit.trim(),
        note: note?.trim() || '',
      })),
      steps: form.steps.map(({ instruction, imageUrl }, index) => ({
        order: index + 1,
        instruction: instruction.trim(),
        imageUrl: imageUrl?.trim() || '',
      })),
    };

    await onSubmit(payload);
  };

  const hasErrors = Object.keys(errors).length > 0;
  const acceptedLabels = (uploadPolicy.allowedLabels || IMAGE_UPLOAD_CONFIG.ALLOWED_LABELS).join(
    ', '
  );
  const acceptAttr = [
    ...(uploadPolicy.allowedMimeTypes || IMAGE_UPLOAD_CONFIG.ALLOWED_MIME_TYPES),
    ...(uploadPolicy.allowedExtensions || IMAGE_UPLOAD_CONFIG.ALLOWED_EXTENSIONS),
  ].join(',');

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-8">
      {hasErrors && (
        <div
          ref={errorBannerRef}
          role="alert"
          className="flex items-center gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
        >
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>Vui lòng kiểm tra lại các trường thông tin còn thiếu hoặc chưa hợp lệ.</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="md:col-span-2">
          <Input
            id="recipe-title"
            name="title"
            label="Tên món ăn"
            required
            placeholder="VD: Cá hồi áp chảo sốt bơ tỏi"
            value={form.title}
            onChange={(e) => handleFieldChange('title', e.target.value)}
            error={errors.title}
          />
        </div>

        <div className="md:col-span-2">
          <Textarea
            id="recipe-description"
            name="description"
            label="Mô tả ngắn"
            required
            rows={3}
            placeholder="Giới thiệu hương vị, điểm đặc biệt của món ăn..."
            value={form.description}
            onChange={(e) => handleFieldChange('description', e.target.value)}
            error={errors.description}
          />
        </div>

        <Select
          id="recipe-category"
          name="category"
          label="Loại món"
          required
          placeholder="Chọn loại món"
          options={categoryOptions}
          value={form.category}
          onChange={(e) => handleFieldChange('category', e.target.value)}
          error={errors.category}
        />

        <Select
          id="recipe-difficulty"
          name="difficulty"
          label="Độ khó"
          required
          options={DIFFICULTY_OPTIONS}
          value={form.difficulty}
          onChange={(e) => handleFieldChange('difficulty', e.target.value)}
        />

        <div className="grid grid-cols-3 gap-3 md:col-span-2">
          <Input
            id="recipe-prepTime"
            name="prepTime"
            type="number"
            min="0"
            label="Chuẩn bị (phút)"
            required
            value={form.prepTime}
            onChange={(e) => handleFieldChange('prepTime', e.target.value)}
            error={errors.prepTime}
          />
          <Input
            id="recipe-cookTime"
            name="cookTime"
            type="number"
            min="1"
            label="Nấu (phút)"
            required
            value={form.cookTime}
            onChange={(e) => handleFieldChange('cookTime', e.target.value)}
            error={errors.cookTime}
          />
          <Input
            id="recipe-servings"
            name="servings"
            type="number"
            min="1"
            max="50"
            label="Khẩu phần"
            required
            value={form.servings}
            onChange={(e) => handleFieldChange('servings', e.target.value)}
            error={errors.servings}
          />
        </div>

        <div className="space-y-3 md:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="recipe-imageUrl"
              className="block text-sm font-medium text-stone-700 dark:text-slate-200"
            >
              Ảnh đại diện món ăn
            </label>
            <span className="text-xs text-stone-500 dark:text-slate-400">
              Định dạng: {acceptedLabels} • Tối đa {uploadPolicy.maxFileSizeMB}MB
            </span>
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              if (!uploadingCover) setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDropCover}
            className={`relative rounded-2xl border-2 border-dashed p-5 transition-colors ${
              isDragging
                ? 'border-brand-500 bg-brand-50/70 dark:border-brand-400 dark:bg-brand-950/30'
                : uploadError
                  ? 'border-red-300 bg-red-50/40 dark:border-red-800 dark:bg-red-950/20'
                  : 'border-stone-300 bg-stone-50/60 hover:border-stone-400 dark:border-slate-700 dark:bg-slate-800/40 dark:hover:border-slate-600'
            }`}
          >
            <input
              ref={coverInputRef}
              type="file"
              accept={acceptAttr}
              className="hidden"
              disabled={uploadingCover}
              onChange={(e) => handleCoverUpload(e.target.files?.[0])}
            />

            {form.imageUrl ? (
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <div className="relative h-40 w-full shrink-0 overflow-hidden rounded-xl border border-stone-200 bg-white sm:w-64 dark:border-slate-700 dark:bg-slate-900">
                  <img
                    src={getImageUrl(form.imageUrl)}
                    alt="Xem trước ảnh món ăn"
                    onError={(e) => {
                      e.currentTarget.src = '/images/default-recipe.svg';
                    }}
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={handleClearCover}
                    aria-label="Xóa ảnh đại diện"
                    className="absolute right-2 top-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-stone-900/70 text-white hover:bg-red-600"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex-1 space-y-2.5">
                  {uploadedMeta ? (
                    <div className="flex items-start gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{uploadedMeta.originalName}</p>
                        <p>
                          {[uploadedMeta.format, uploadedMeta.sizeFormatted]
                            .filter(Boolean)
                            .join(' • ')}{' '}
                          — Đã kiểm tra hợp lệ trên server
                        </p>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-stone-500 dark:text-slate-400">
                      Kéo thả ảnh khác vào khung này hoặc nhấn nút bên dưới để thay đổi.
                    </p>
                  )}

                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={uploadingCover}
                      onClick={() => coverInputRef.current?.click()}
                    >
                      <Upload className="h-4 w-4" aria-hidden="true" />
                      {uploadingCover ? `Đang tải (${uploadProgress}%)...` : 'Đổi ảnh khác'}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={uploadingCover}
                      onClick={handleClearCover}
                    >
                      Gỡ ảnh
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center gap-2 py-4 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-100 text-brand-600 dark:bg-brand-950/60 dark:text-brand-400">
                  <ImageIcon className="h-6 w-6" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-stone-800 dark:text-slate-100">
                    {isDragging
                      ? 'Thả ảnh vào đây để tải lên'
                      : 'Kéo thả ảnh món ăn vào đây hoặc chọn từ máy'}
                  </p>
                  <p className="mt-0.5 text-xs text-stone-500 dark:text-slate-400">
                    Chấp nhận {acceptedLabels} • Dung lượng tối đa {uploadPolicy.maxFileSizeMB}MB
                    (kiểm tra định dạng & chữ ký tệp ở server)
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-1"
                  disabled={uploadingCover}
                  onClick={() => coverInputRef.current?.click()}
                >
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  {uploadingCover ? `Đang tải (${uploadProgress}%)...` : 'Chọn ảnh từ máy'}
                </Button>
              </div>
            )}

            {uploadingCover && (
              <div className="mt-4 space-y-1">
                <div className="flex justify-between text-xs font-medium text-brand-700 dark:text-brand-300">
                  <span>Đang tải ảnh và xác thực ở server...</span>
                  <span>{uploadProgress}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-stone-200 dark:bg-slate-700">
                  <div
                    className="h-full rounded-full bg-brand-600 transition-all duration-150"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {uploadError && (
            <p
              role="alert"
              className="flex items-center gap-1.5 text-xs font-medium text-red-600 dark:text-red-400"
            >
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{uploadError}</span>
            </p>
          )}

          <Input
            id="recipe-imageUrl"
            name="imageUrl"
            label="Hoặc dán URL ảnh"
            placeholder="/images/pho-bo.svg hoặc https://..."
            value={form.imageUrl}
            onChange={(e) => {
              setUploadedMeta(null);
              handleFieldChange('imageUrl', e.target.value);
            }}
            error={errors.imageUrl}
          />
        </div>
      </div>

      <div className="border-t border-stone-200 pt-6 dark:border-slate-800">
        <DynamicIngredientsInput
          items={form.ingredients}
          onChange={(next) => {
            setForm((prev) => ({ ...prev, ingredients: next }));
            setErrors((prev) => ({ ...prev, ingredients: '', ingredientItems: [] }));
          }}
          errors={errors.ingredientItems || []}
          listError={errors.ingredients}
        />
      </div>

      <div className="border-t border-stone-200 pt-6 dark:border-slate-800">
        <DynamicStepsInput
          items={form.steps}
          onChange={(next) => {
            setForm((prev) => ({ ...prev, steps: next }));
            setErrors((prev) => ({ ...prev, steps: '', stepItems: [] }));
          }}
          errors={errors.stepItems || []}
          listError={errors.steps}
          uploadPolicy={uploadPolicy}
        />
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-stone-200 pt-6 dark:border-slate-800">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel} disabled={submitting}>
            Hủy
          </Button>
        )}
        <Button type="submit" size="lg" loading={submitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
};

export default RecipeForm;
