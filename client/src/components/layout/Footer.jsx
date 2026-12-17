import { ChefHat } from 'lucide-react';
import { Link } from 'react-router-dom';

const Footer = () => (
  <footer className="mt-16 border-t border-stone-200 bg-white dark:border-slate-800 dark:bg-slate-950">
    <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-stone-500 sm:flex-row sm:px-6 lg:px-8 dark:text-slate-400">
      <div className="flex items-center gap-2 font-semibold text-stone-800 dark:text-slate-200">
        <ChefHat className="h-5 w-5 text-brand-600" aria-hidden="true" />
        <span>BếpNhà — Sổ tay công thức nấu ăn</span>
      </div>
      <div className="flex items-center gap-5">
        <Link to="/" className="hover:text-brand-600">
          Khám phá
        </Link>
        <Link to="/meal-plan" className="hover:text-brand-600">
          Thực đơn tuần
        </Link>
        <Link to="/favorites" className="hover:text-brand-600">
          Yêu thích
        </Link>
      </div>
      <p>© {new Date().getFullYear()} BếpNhà</p>
    </div>
  </footer>
);

export default Footer;
