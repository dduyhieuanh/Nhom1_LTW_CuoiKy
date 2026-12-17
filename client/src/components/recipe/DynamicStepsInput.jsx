import { useState } from 'react';
import { Plus, Trash2, Upload } from 'lucide-react';
import Button from '../ui/Button';
import Textarea from '../ui/Textarea';
import Input from '../ui/Input';
import { uploadService } from '../../services/uploadService';
import { extractErrorMessage, getImageUrl } from '../../utils/formatters';
import { useToast } from '../../context/ToastContext';

export const createEmptyStep = () => ({
  _uid: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  instruction: '',
  imageUrl: '',
});

const DynamicStepsInput = ({ items = [], onChange, errors = [], listError = '' }) => {
  const { showToast } = useToast();
  const [uploadingUid, setUploadingUid] = useState(null);

  const handleFieldChange = (uid, field, value) => {
    onChange(
      items.map((step) => (step._uid === uid ? { ...step, [field]: value } : step))
    );
  };

  const handleAdd = () => {
    onChange([...items, createEmptyStep()]);
  };

  const handleRemove = (uid) => {
    if (items.length <= 1) return;
    onChange(items.filter((step) => step._uid !== uid));
  };

  const handleUploadStepImage = async (uid, file) => {
    if (!file) return;
    setUploadingUid(uid);
    try {
      const res = await uploadService.uploadImage(file);
      handleFieldChange(uid, 'imageUrl', res.data.url);
      showToast('Đã tải ảnh bước làm lên', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setUploadingUid(null);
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
            Mô tả từng bước cụ thể, có thể đính kèm ảnh minh họa (URL hoặc tải ảnh lên).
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
                  />
                </div>
                <label className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm font-medium text-stone-700 hover:bg-stone-50 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200">
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  {uploadingUid === step._uid ? 'Đang tải...' : 'Tải ảnh'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={uploadingUid === step._uid}
                    onChange={(e) => handleUploadStepImage(step._uid, e.target.files?.[0])}
                  />
                </label>
              </div>

              {step.imageUrl && (
                <div className="mt-2.5">
                  <img
                    src={getImageUrl(step.imageUrl)}
                    alt={`Minh họa bước ${idx + 1}`}
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                    className="h-28 w-48 rounded-lg object-cover border border-stone-200 dark:border-slate-700"
                  />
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
