import { useState } from 'react';
import { Plus, Trash2, Upload, X, AlertCircle } from 'lucide-react';
import Button from '../ui/Button';
import Textarea from '../ui/Textarea';
import Input from '../ui/Input';
import { uploadService } from '../../services/uploadService';
import { IMAGE_UPLOAD_CONFIG } from '../../utils/constants';
import { validateImageFile } from '../../utils/validators';
import { extractErrorMessage, getImageUrl } from '../../utils/formatters';
import { useToast } from '../../context/ToastContext';

export const createEmptyStep = () => ({
  _uid: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  instruction: '',
  imageUrl: '',
});

const DynamicStepsInput = ({
  items = [],
  onChange,
  errors = [],
  listError = '',
  uploadPolicy = {},
}) => {
  const { showToast } = useToast();
  const [uploadingUid, setUploadingUid] = useState(null);
  const [uploadProgressMap, setUploadProgressMap] = useState({});
  const [stepUploadErrors, setStepUploadErrors] = useState({});

  const acceptAttr = [
    ...(uploadPolicy.allowedMimeTypes || IMAGE_UPLOAD_CONFIG.ALLOWED_MIME_TYPES),
    ...(uploadPolicy.allowedExtensions || IMAGE_UPLOAD_CONFIG.ALLOWED_EXTENSIONS),
  ].join(',');
  const acceptedLabels = (uploadPolicy.allowedLabels || IMAGE_UPLOAD_CONFIG.ALLOWED_LABELS).join(
    ', '
  );
  const maxMB = uploadPolicy.maxFileSizeMB || IMAGE_UPLOAD_CONFIG.MAX_SIZE_MB;

  const handleFieldChange = (uid, field, value) => {
    onChange(
      items.map((step) => (step._uid === uid ? { ...step, [field]: value } : step))
    );
    if (field === 'imageUrl' && stepUploadErrors[uid]) {
      setStepUploadErrors((prev) => ({ ...prev, [uid]: '' }));
    }
  };

  const handleAdd = () => {
    onChange([...items, createEmptyStep()]);
  };

  const handleRemove = (uid) => {
    if (items.length <= 1) return;
    onChange(items.filter((step) => step._uid !== uid));
  };

  const handleUploadStepImage = async (uid, inputEl) => {
    const file = inputEl?.files?.[0];
    if (!file) return;

    const validationError = validateImageFile(file, uploadPolicy);
    if (validationError) {
      setStepUploadErrors((prev) => ({ ...prev, [uid]: validationError }));
      showToast(validationError, 'error');
      inputEl.value = '';
      return;
    }

    setStepUploadErrors((prev) => ({ ...prev, [uid]: '' }));
    setUploadingUid(uid);
    setUploadProgressMap((prev) => ({ ...prev, [uid]: 0 }));
    try {
      const res = await uploadService.uploadImage(file, {
        onProgress: (percent) =>
          setUploadProgressMap((prev) => ({ ...prev, [uid]: percent })),
      });
      handleFieldChange(uid, 'imageUrl', res.data.url);
      showToast('Đã tải ảnh bước làm lên', 'success');
    } catch (err) {
      const message = extractErrorMessage(err);
      setStepUploadErrors((prev) => ({ ...prev, [uid]: message }));
      showToast(message, 'error');
    } finally {
      setUploadingUid(null);
      setUploadProgressMap((prev) => ({ ...prev, [uid]: 0 }));
      if (inputEl) inputEl.value = '';
    }
  };

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-bold text-stone-900 dark:text-white">
            Các bước thực hiện <span className="text-red-500">*</span>
          </h3>
          <p className="text-xs text-stone-500 dark:text-slate-400">
            Mô tả từng bước cụ thể, có thể đính kèm ảnh ({acceptedLabels}, tối đa {maxMB}MB).
          </p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={handleAdd}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Thêm bước
        </Button>
      </div>

      {listError && <p className="text-xs text-red-600 dark:text-red-400">{listError}</p>}

      <div className="space-y-4">
        {items.map((step, idx) => {
          const rowErr = errors[idx] || {};
          const uploadErr = stepUploadErrors[step._uid];
          const progress = uploadProgressMap[step._uid] || 0;
          const isUploading = uploadingUid === step._uid;
          return (
            <div
              key={step._uid}
              className="rounded-xl border border-stone-200 bg-stone-50/70 p-4 dark:border-slate-700 dark:bg-slate-800/50"
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="inline-flex h-7 items-center rounded-full bg-brand-600 px-3 text-xs font-bold text-white">
                  Bước {idx + 1}
                </span>
                <button
                  type="button"
                  onClick={() => handleRemove(step._uid)}
                  disabled={items.length <= 1}
                  aria-label={`Xóa bước ${idx + 1}`}
                  className="rounded-lg p-1.5 text-stone-400 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-30 dark:hover:bg-red-950/40"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <Textarea
                id={`step-inst-${step._uid}`}
                name={`step-inst-${step._uid}`}
                label="Hướng dẫn"
                rows={2}
                placeholder="Mô tả thao tác chế biến..."
                value={step.instruction}
                onChange={(e) => handleFieldChange(step._uid, 'instruction', e.target.value)}
                error={rowErr.instruction}
              />

              <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end">
                <div className="flex-1">
                  <Input
                    id={`step-img-${step._uid}`}
                    name={`step-img-${step._uid}`}
                    label="Ảnh minh họa (URL tuỳ chọn)"
                    placeholder="/images/step-cook.svg hoặc https://..."
                    value={step.imageUrl || ''}
                    onChange={(e) => handleFieldChange(step._uid, 'imageUrl', e.target.value)}
                    error={rowErr.imageUrl}
                  />
                </div>
                <label
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm font-medium text-stone-700 hover:bg-stone-50 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 ${
                    isUploading ? 'cursor-wait opacity-70' : 'cursor-pointer'
                  }`}
                >
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  {isUploading ? `Đang tải (${progress}%)...` : 'Tải ảnh'}
                  <input
                    type="file"
                    accept={acceptAttr}
                    className="hidden"
                    disabled={isUploading}
                    onChange={(e) => handleUploadStepImage(step._uid, e.target)}
                  />
                </label>
              </div>

              {uploadErr && (
                <p
                  role="alert"
                  className="mt-2 flex items-center gap-1.5 text-xs font-medium text-red-600 dark:text-red-400"
                >
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{uploadErr}</span>
                </p>
              )}

              {step.imageUrl && (
                <div className="relative mt-2.5 inline-block">
                  <img
                    src={getImageUrl(step.imageUrl)}
                    alt={`Minh họa bước ${idx + 1}`}
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                    className="h-28 w-48 rounded-lg border border-stone-200 object-cover dark:border-slate-700"
                  />
                  <button
                    type="button"
                    onClick={() => handleFieldChange(step._uid, 'imageUrl', '')}
                    aria-label={`Xóa ảnh bước ${idx + 1}`}
                    className="absolute right-1.5 top-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full bg-stone-900/70 text-white hover:bg-red-600"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default DynamicStepsInput;
