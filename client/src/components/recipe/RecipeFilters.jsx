import { useRef } from 'react';
import { Search, RotateCcw } from 'lucide-react';
import Input from '../ui/Input';
import Select from '../ui/Select';
import Button from '../ui/Button';
import {
  DIFFICULTY_OPTIONS,
  TIME_FILTER_OPTIONS,
  SORT_OPTIONS,
} from '../../utils/constants';

const RecipeFilters = ({
  searchText,
  onSearchChange,
  category,
  onCategoryChange,
  maxTime,
  onMaxTimeChange,
  difficulty,
  onDifficultyChange,
  sort,
  onSortChange,
  categories = [],
  onReset,
  hasActiveFilters = false,
}) => {
  const searchInputRef = useRef(null);

  const categoryOptions = categories.map((cat) => ({
    value: cat._id,
    label: `${cat.name} (${cat.recipeCount ?? 0})`,
  }));

  const handleFocusSearch = () => {
    searchInputRef.current?.focus();
  };

  return (
    <form
      onSubmit={(e) => e.preventDefault()}
      aria-label="Bộ lọc tìm kiếm công thức"
      className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-12">
        <div className="sm:col-span-2 lg:col-span-4">
          <div className="relative">
            <Input
              ref={searchInputRef}
              id="recipe-search"
              name="q"
              label="Tìm theo tên món"
              value={searchText}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Ví dụ: phở bò, bún chả, trứng..."
              className="pr-10"
            />
            <button
              type="button"
              onClick={handleFocusSearch}
              aria-label="Tập trung ô tìm kiếm"
              className="absolute right-3 top-[2.35rem] text-stone-400 hover:text-brand-600"
            >
              <Search className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="lg:col-span-2">
          <Select
            id="filter-category"
            name="category"
            label="Loại món"
            value={category}
            onChange={(e) => onCategoryChange(e.target.value)}
            options={categoryOptions}
            placeholder="Tất cả"
          />
        </div>

        <div className="lg:col-span-2">
          <Select
            id="filter-max-time"
            name="maxTime"
            label="Thời gian nấu"
            value={maxTime}
            onChange={(e) => onMaxTimeChange(e.target.value)}
            options={TIME_FILTER_OPTIONS.filter((opt) => opt.value !== '')}
            placeholder="Mọi thời gian"
          />
        </div>

        <div className="lg:col-span-2">
          <Select
            id="filter-difficulty"
            name="difficulty"
            label="Độ khó"
            value={difficulty}
            onChange={(e) => onDifficultyChange(e.target.value)}
            options={DIFFICULTY_OPTIONS}
            placeholder="Tất cả"
          />
        </div>

        <div className="lg:col-span-2">
          <Select
            id="filter-sort"
            name="sort"
            label="Sắp xếp"
            value={sort}
            onChange={(e) => onSortChange(e.target.value)}
            options={SORT_OPTIONS}
          />
        </div>
      </div>

      {hasActiveFilters && (
        <div className="mt-4 flex justify-end border-t border-stone-100 pt-3 dark:border-slate-800">
          <Button variant="ghost" size="sm" onClick={onReset}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Đặt lại bộ lọc
          </Button>
        </div>
      )}
    </form>
  );
};

export default RecipeFilters;
