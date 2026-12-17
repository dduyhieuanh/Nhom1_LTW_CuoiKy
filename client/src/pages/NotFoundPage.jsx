import { Link } from 'react-router-dom';
import { Utensils } from 'lucide-react';
import Button from '../components/ui/Button';

const NotFoundPage = () => (
  <div className="mx-auto flex max-w-md flex-col items-center py-16 text-center">
    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-100 text-brand-700 dark:bg-slate-800 dark:text-brand-500">
      <Utensils className="h-8 w-8" aria-hidden="true" />
    </div>
    <p className="mt-5 text-5xl font-extrabold text-brand-600">404</p>
    <h1 className="mt-2 text-2xl font-bold text-stone-900 dark:text-white">
      Không tìm thấy trang
    </h1>
    <p className="mt-2 text-sm text-stone-500 dark:text-slate-400">
      Đường dẫn bạn truy cập không tồn tại hoặc đã bị di chuyển.
    </p>
    <Link to="/" className="mt-6">
      <Button>Quay về trang chủ</Button>
    </Link>
  </div>
);

export default NotFoundPage;
