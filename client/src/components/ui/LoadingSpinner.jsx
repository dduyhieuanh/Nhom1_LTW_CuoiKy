import { Loader2 } from 'lucide-react';

const LoadingSpinner = ({ label = 'Đang tải dữ liệu...', fullHeight = false }) => (
  <div
    className={`flex flex-col items-center justify-center gap-3 text-stone-500 dark:text-slate-400 ${
      fullHeight ? 'min-h-[50vh]' : 'py-12'
    }`}
    role="status"
  >
    <Loader2 className="h-8 w-8 animate-spin text-brand-600" aria-hidden="true" />
    <span className="text-sm font-medium">{label}</span>
  </div>
);

export default LoadingSpinner;
