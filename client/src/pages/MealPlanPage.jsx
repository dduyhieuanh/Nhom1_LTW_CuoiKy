import { useState, useEffect, useMemo, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  ChevronLeft,
  ChevronRight,
  ShoppingCart,
  Trash2,
  Calendar,
} from 'lucide-react';
import {
  fetchMealPlan,
  updateMealSlot,
  fetchShoppingList,
  clearWeekPlan,
  setWeekStart,
} from '../store/slices/mealPlanSlice';
import { useToast } from '../context/ToastContext';
import MealSlotCard from '../components/mealplan/MealSlotCard';
import RecipePickerModal from '../components/mealplan/RecipePickerModal';
import ShoppingListPanel from '../components/mealplan/ShoppingListPanel';
import Button from '../components/ui/Button';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import { DAYS_OF_WEEK, MEAL_TYPES } from '../utils/constants';
import {
  shiftWeekISO,
  getWeekRangeLabel,
  getDayDateLabel,
  getMondayISO,
} from '../utils/formatters';

const MealPlanPage = () => {
  const dispatch = useDispatch();
  const { showToast } = useToast();
  const { weekStart, slots, shoppingList, loading, shoppingLoading } = useSelector(
    (state) => state.mealPlan
  );

  const [pickerSlot, setPickerSlot] = useState(null);
  const [clearOpen, setClearOpen] = useState(false);
  const [showShopping, setShowShopping] = useState(false);

  useEffect(() => {
    dispatch(fetchMealPlan(weekStart));
    setShowShopping(false);
  }, [dispatch, weekStart]);

  const slotMap = useMemo(
    () =>
      slots.reduce((acc, slot) => {
        const key = `${slot.dayOfWeek}-${slot.mealType}`;
        return { ...acc, [key]: slot.recipe };
      }, {}),
    [slots]
  );

  const handleSelectRecipe = useCallback(
    async (recipe) => {
      if (!pickerSlot) return;
      const action = await dispatch(
        updateMealSlot({
          weekStart,
          dayOfWeek: pickerSlot.dayOfWeek,
          mealType: pickerSlot.mealType,
          recipeId: recipe._id,
        })
      );
      setPickerSlot(null);
      if (updateMealSlot.fulfilled.match(action)) {
        showToast(`Đã thêm "${recipe.title}" vào thực đơn`, 'success');
        if (showShopping) {
          dispatch(fetchShoppingList(weekStart));
        }
      } else {
        showToast(action.payload || 'Không cập nhật được bữa ăn', 'error');
      }
    },
    [dispatch, pickerSlot, weekStart, showShopping, showToast]
  );

  const handleRemoveSlot = useCallback(
    async (dayOfWeek, mealType) => {
      const action = await dispatch(
        updateMealSlot({ weekStart, dayOfWeek, mealType, recipeId: null })
      );
      if (updateMealSlot.fulfilled.match(action)) {
        showToast('Đã gỡ món khỏi bữa ăn', 'info');
        if (showShopping) {
          dispatch(fetchShoppingList(weekStart));
        }
      }
    },
    [dispatch, weekStart, showShopping, showToast]
  );

  const handleGenerateShoppingList = async () => {
    setShowShopping(true);
    const action = await dispatch(fetchShoppingList(weekStart));
    if (fetchShoppingList.fulfilled.match(action)) {
      showToast('Đã tổng hợp danh sách đi chợ cho cả tuần', 'success');
    } else {
      showToast(action.payload || 'Không sinh được danh sách đi chợ', 'error');
    }
  };

  const handleClearWeek = async () => {
    const action = await dispatch(clearWeekPlan(weekStart));
    setClearOpen(false);
    if (clearWeekPlan.fulfilled.match(action)) {
      showToast('Đã xóa toàn bộ thực đơn tuần này', 'info');
    }
  };

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm lg:flex-row lg:items-center lg:justify-between dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold text-stone-900 dark:text-white">
            <Calendar className="h-6 w-6 text-brand-600" aria-hidden="true" />
            Thực đơn tuần (7 ngày × 3 bữa)
          </h1>
          <p className="mt-1 text-sm text-stone-500 dark:text-slate-400">
            Đã lên lịch {slots.length}/21 bữa ăn cho tuần {getWeekRangeLabel(weekStart)}.
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-xl border border-stone-200 bg-stone-50 p-1 dark:border-slate-700 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => dispatch(setWeekStart(shiftWeekISO(weekStart, -1)))}
              aria-label="Tuần trước"
              className="rounded-lg p-1.5 text-stone-600 hover:bg-white dark:text-slate-300 dark:hover:bg-slate-700"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => dispatch(setWeekStart(getMondayISO()))}
              className="px-3 text-xs font-semibold text-stone-800 dark:text-slate-100"
            >
              {getWeekRangeLabel(weekStart)}
            </button>
            <button
              type="button"
              onClick={() => dispatch(setWeekStart(shiftWeekISO(weekStart, 1)))}
              aria-label="Tuần sau"
              className="rounded-lg p-1.5 text-stone-600 hover:bg-white dark:text-slate-300 dark:hover:bg-slate-700"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <Button onClick={handleGenerateShoppingList} loading={shoppingLoading}>
            <ShoppingCart className="h-4 w-4" aria-hidden="true" />
            Sinh danh sách đi chợ
          </Button>

          {slots.length > 0 && (
            <Button variant="outline" onClick={() => setClearOpen(true)}>
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Xóa tuần
            </Button>
          )}
        </div>
      </section>

      {loading ? (
        <LoadingSpinner label="Đang tải thực đơn tuần..." />
      ) : (
        <section aria-label="Bảng thực đơn 7 ngày" className="overflow-x-auto pb-2">
          <div className="min-w-[880px] space-y-3">
            <div className="grid grid-cols-8 gap-2.5">
              <div className="px-2 py-1 text-xs font-bold uppercase tracking-wider text-stone-400">
                Bữa / Ngày
              </div>
              {DAYS_OF_WEEK.map((day) => (
                <div
                  key={day.index}
                  className="rounded-xl bg-stone-100 px-2 py-2 text-center dark:bg-slate-800"
                >
                  <p className="text-xs font-bold text-stone-900 dark:text-white">
                    {day.label}
                  </p>
                  <p className="text-[11px] text-stone-500 dark:text-slate-400">
                    {getDayDateLabel(weekStart, day.index)}
                  </p>
                </div>
              ))}
            </div>

            {MEAL_TYPES.map((meal) => (
              <div key={meal.value} className="grid grid-cols-8 gap-2.5">
                <div className="flex items-center justify-center rounded-xl bg-brand-50 px-2 text-center text-xs font-bold text-brand-800 dark:bg-brand-900/20 dark:text-brand-200">
                  {meal.label}
                </div>
                {DAYS_OF_WEEK.map((day) => {
                  const slotKey = `${day.index}-${meal.value}`;
                  const recipe = slotMap[slotKey] || null;
                  return (
                    <div key={slotKey} className="h-28">
                      <MealSlotCard
                        mealLabel={meal.label}
                        recipe={recipe}
                        onPick={() =>
                          setPickerSlot({
                            dayOfWeek: day.index,
                            dayLabel: day.label,
                            mealType: meal.value,
                            mealLabel: meal.label,
                          })
                        }
                        onRemove={() => handleRemoveSlot(day.index, meal.value)}
                      />
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </section>
      )}

      {showShopping && (
        <ShoppingListPanel
          weekStart={weekStart}
          items={shoppingList}
          loading={shoppingLoading}
        />
      )}

      <RecipePickerModal
        isOpen={Boolean(pickerSlot)}
        onClose={() => setPickerSlot(null)}
        title={
          pickerSlot
            ? `Chọn món cho ${pickerSlot.mealLabel} — ${pickerSlot.dayLabel}`
            : 'Chọn công thức'
        }
        onSelect={handleSelectRecipe}
      />

      <ConfirmDialog
        isOpen={clearOpen}
        onClose={() => setClearOpen(false)}
        onConfirm={handleClearWeek}
        title="Xóa thực đơn tuần"
        message={`Xóa toàn bộ ${slots.length} món đã xếp trong tuần ${getWeekRangeLabel(weekStart)}?`}
        confirmLabel="Xóa hết"
      />
    </div>
  );
};

export default MealPlanPage;
