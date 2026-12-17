import { useState, useEffect } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  ChefHat,
  Sun,
  Moon,
  Menu,
  X,
  Plus,
  Heart,
  Calendar,
  BookOpen,
  Shield,
  LogOut,
  User,
} from 'lucide-react';
import useAuth from '../../hooks/useAuth';
import { useTheme } from '../../context/ThemeContext';
import { useDispatch } from 'react-redux';
import { clearFavorites } from '../../store/slices/favoritesSlice';
import { resetMealPlan } from '../../store/slices/mealPlanSlice';
import { useToast } from '../../context/ToastContext';

const Header = () => {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        setMobileOpen(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleLogout = () => {
    logout();
    dispatch(clearFavorites());
    dispatch(resetMealPlan());
    showToast('Đã đăng xuất tài khoản', 'info');
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-brand-100 text-brand-800 dark:bg-brand-900/40 dark:text-brand-200'
        : 'text-stone-700 hover:bg-stone-100 dark:text-slate-300 dark:hover:bg-slate-800'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/90">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-stone-900 dark:text-white"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
            <ChefHat className="h-5 w-5" aria-hidden="true" />
          </span>
          <span>
            Bếp<span className="text-brand-600">Nhà</span>
          </span>
        </Link>

        <nav aria-label="Điều hướng chính" className="hidden items-center gap-1 lg:flex">
          <NavLink to="/" end className={navLinkClass}>
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            Khám phá
          </NavLink>
          {isAuthenticated && (
            <>
              <NavLink to="/my-recipes" className={navLinkClass}>
                Công thức của tôi
              </NavLink>
              <NavLink to="/favorites" className={navLinkClass}>
                <Heart className="h-4 w-4" aria-hidden="true" />
                Yêu thích
              </NavLink>
              <NavLink to="/meal-plan" className={navLinkClass}>
                <Calendar className="h-4 w-4" aria-hidden="true" />
                Thực đơn tuần
              </NavLink>
            </>
          )}
          {isAdmin && (
            <NavLink to="/admin" className={navLinkClass}>
              <Shield className="h-4 w-4" aria-hidden="true" />
              Quản trị
            </NavLink>
          )}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {isAuthenticated ? (
            <div className="hidden items-center gap-2 lg:flex">
              <Link
                to="/recipes/new"
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 text-sm font-medium text-white shadow-sm hover:bg-brand-700"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Đăng món
              </Link>
              <div className="flex items-center gap-2 rounded-xl border border-stone-200 px-3 py-1.5 dark:border-slate-700">
                <User className="h-4 w-4 text-stone-500 dark:text-slate-400" aria-hidden="true" />
                <span className="max-w-[120px] truncate text-sm font-medium text-stone-800 dark:text-slate-200">
                  {user?.name}
                </span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Đăng xuất"
                title="Đăng xuất"
                className="flex h-9 w-9 items-center justify-center rounded-xl text-stone-600 hover:bg-red-50 hover:text-red-600 dark:text-slate-300 dark:hover:bg-red-950/40 dark:hover:text-red-400"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="hidden items-center gap-2 lg:flex">
              <Link
                to="/login"
                className="rounded-xl px-3.5 py-2 text-sm font-medium text-stone-700 hover:bg-stone-100 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Đăng nhập
              </Link>
              <Link
                to="/register"
                className="rounded-xl bg-brand-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-brand-700"
              >
                Đăng ký
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Mở menu điều hướng"
            aria-expanded={mobileOpen}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-stone-200 text-stone-700 lg:hidden dark:border-slate-700 dark:text-slate-200"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Menu di động"
          className="border-t border-stone-200 bg-white px-4 pb-4 pt-3 lg:hidden dark:border-slate-800 dark:bg-slate-950"
        >
          <div className="flex flex-col gap-1">
            <NavLink to="/" end className={navLinkClass}>
              <BookOpen className="h-4 w-4" />
              Khám phá công thức
            </NavLink>
            {isAuthenticated ? (
              <>
                <NavLink to="/recipes/new" className={navLinkClass}>
                  <Plus className="h-4 w-4" />
                  Đăng công thức mới
                </NavLink>
                <NavLink to="/my-recipes" className={navLinkClass}>
                  Công thức của tôi
                </NavLink>
                <NavLink to="/favorites" className={navLinkClass}>
                  <Heart className="h-4 w-4" />
                  Món yêu thích
                </NavLink>
                <NavLink to="/meal-plan" className={navLinkClass}>
                  <Calendar className="h-4 w-4" />
                  Thực đơn tuần & đi chợ
                </NavLink>
                {isAdmin && (
                  <NavLink to="/admin" className={navLinkClass}>
                    <Shield className="h-4 w-4" />
                    Trang quản trị
                  </NavLink>
                )}
                <div className="mt-2 flex items-center justify-between border-t border-stone-200 pt-3 dark:border-slate-800">
                  <span className="text-sm font-medium text-stone-700 dark:text-slate-200">
                    {user?.name} ({user?.role})
                  </span>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
                  >
                    <LogOut className="h-4 w-4" />
                    Đăng xuất
                  </button>
                </div>
              </>
            ) : (
              <div className="mt-2 flex gap-2 border-t border-stone-200 pt-3 dark:border-slate-800">
                <Link
                  to="/login"
                  className="flex-1 rounded-xl border border-stone-300 px-3 py-2 text-center text-sm font-medium text-stone-700 dark:border-slate-700 dark:text-slate-200"
                >
                  Đăng nhập
                </Link>
                <Link
                  to="/register"
                  className="flex-1 rounded-xl bg-brand-600 px-3 py-2 text-center text-sm font-medium text-white"
                >
                  Đăng ký
                </Link>
              </div>
            )}
          </div>
        </nav>
      )}
    </header>
  );
};

export default Header;
