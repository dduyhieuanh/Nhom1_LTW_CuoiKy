import { Utensils } from 'lucide-react';

const EmptyState = ({
  icon: Icon = Utensils,
  title = 'Chưa có dữ liệu',
  description = '',
  action = null,
}) => (
  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-white/70 px-6 py-12 text-center dark:border-slate-700 dark:bg-slate-900/50">
    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-brand-100 text-brand-700 dark:bg-slate-800 dark:text-brand-500">
      <Icon className="h-6 w-6" aria-hidden="true" />
    </div>
    <h3 className="text-base font-bold text-stone-900 dark:text-white">{title}</h3>
    {description && (
      <p className="mt-1 max-w-md text-sm text-stone-500 dark:text-slate-400">{description}</p>
    )}
    {action && <div className="mt-5">{action}</div>}
  </div>
);

export default EmptyState;
