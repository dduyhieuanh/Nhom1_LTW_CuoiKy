import { Plus, Trash2 } from 'lucide-react';
import Button from '../ui/Button';
import Input from '../ui/Input';
import { COMMON_UNITS } from '../../utils/constants';

export const createEmptyIngredient = () => ({
  _uid: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  name: '',
  quantity: '',
  unit: 'g',
  note: '',
});

const DynamicIngredientsInput = ({
  items = [],
  onChange,
  errors = [],
  listError = '',
}) => {
  const handleFieldChange = (uid, field, value) => {
    const updated = items.map((item) =>
      item._uid === uid ? { ...item, [field]: value } : item
    );
    onChange(updated);
  };

  const handleAdd = () => {
    onChange([...items, createEmptyIngredient()]);
  };

  const handleRemove = (uid) => {
    if (items.length <= 1) return;
    onChange(items.filter((item) => item._uid !== uid));
  };

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-bold text-stone-900 dark:text-white">
            Danh sách nguyên liệu <span className="text-red-500">*</span>
          </h3>
          <p className="text-xs text-stone-500 dark:text-slate-400">
            Nhập rõ số lượng và đơn vị để hệ thống tự động gộp danh sách đi chợ.
          </p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={handleAdd}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Thêm dòng
        </Button>
      </div>

      {listError && <p className="text-xs text-red-600 dark:text-red-400">{listError}</p>}

      <datalist id="common-units-list">
        {COMMON_UNITS.map((u) => (
          <option key={u} value={u} />
        ))}
      </datalist>

      <div className="space-y-3">
        {items.map((item, idx) => {
          const rowErr = errors[idx] || {};
          return (
            <div
              key={item._uid}
              className="grid grid-cols-1 gap-2 rounded-xl border border-stone-200 bg-stone-50/70 p-3 sm:grid-cols-12 sm:items-start dark:border-slate-700 dark:bg-slate-800/50"
            >
              <div className="sm:col-span-4">
                <Input
                  id={`ing-name-${item._uid}`}
                  name={`ing-name-${item._uid}`}
                  label={idx === 0 ? 'Tên nguyên liệu' : undefined}
                  placeholder="VD: Thịt heo ba chỉ"
                  value={item.name}
                  onChange={(e) => handleFieldChange(item._uid, 'name', e.target.value)}
                  error={rowErr.name}
                />
              </div>

              <div className="sm:col-span-2">
                <Input
                  id={`ing-qty-${item._uid}`}
                  name={`ing-qty-${item._uid}`}
                  type="number"
                  step="any"
                  min="0.01"
                  label={idx === 0 ? 'Số lượng' : undefined}
                  placeholder="300"
                  value={item.quantity}
                  onChange={(e) => handleFieldChange(item._uid, 'quantity', e.target.value)}
                  error={rowErr.quantity}
                />
              </div>

              <div className="sm:col-span-2">
                <Input
                  id={`ing-unit-${item._uid}`}
                  name={`ing-unit-${item._uid}`}
                  list="common-units-list"
                  label={idx === 0 ? 'Đơn vị' : undefined}
                  placeholder="g, quả..."
                  value={item.unit}
                  onChange={(e) => handleFieldChange(item._uid, 'unit', e.target.value)}
                  error={rowErr.unit}
                />
              </div>

              <div className="sm:col-span-3">
                <Input
                  id={`ing-note-${item._uid}`}
                  name={`ing-note-${item._uid}`}
                  label={idx === 0 ? 'Ghi chú (tuỳ chọn)' : undefined}
                  placeholder="Thái lát mỏng..."
                  value={item.note || ''}
                  onChange={(e) => handleFieldChange(item._uid, 'note', e.target.value)}
                />
              </div>

              <div className={`flex justify-end sm:col-span-1 ${idx === 0 ? 'sm:mt-7' : 'sm:mt-1.5'}`}>
                <button
                  type="button"
                  onClick={() => handleRemove(item._uid)}
                  disabled={items.length <= 1}
                  aria-label="Xóa dòng nguyên liệu"
                  className="rounded-lg p-2 text-stone-400 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-30 dark:hover:bg-red-950/40"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default DynamicIngredientsInput;
