import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Crown,
  Droplets,
  FileUp,
  LogOut,
  Menu,
  ShieldCheck,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getHomePathForProfile } from './ProtectedRoute';

export default function Navbar() {
  const { user, userProfile, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    function onKeyDown(e) {
      if (e.key === 'Escape') setMobileOpen(false);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  function handleSectionLink(sectionId) {
    setMobileOpen(false);
    if (location.pathname === '/') {
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    navigate(`/#${sectionId}`);
  }

  async function handleLogout() {
    setMobileOpen(false);
    const role = userProfile?.role;
    await logout();
    if (role === 'super_admin') navigate('/super-admin/login');
    else if (role === 'admin') navigate('/admin/login');
    else navigate('/user/login');
  }

  const isAuthenticated = Boolean(user && userProfile);
  const dashboardPath = getHomePathForProfile(userProfile);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <Link to="/" className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-rose-600 text-white shadow-sm">
            <Droplets className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <span className="block truncate text-sm font-bold tracking-tight text-slate-900 sm:text-base">
              ITM NSS Unit
            </span>
            <span className="block truncate text-[11px] font-medium text-slate-500">
              Blood Demand &amp; Verification
            </span>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden items-center gap-1.5 md:flex lg:gap-2">
          <Link
            to="/"
            className="rounded-lg px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
          >
            Home
          </Link>
          <button
            type="button"
            onClick={() => handleSectionLink('donor-wall')}
            className="rounded-lg px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
          >
            Our Heroes
          </button>
          <button
            type="button"
            onClick={() => handleSectionLink('contact-nss')}
            className="rounded-lg px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
          >
            Contact ITM NSS
          </button>

          <div className="mx-1 h-5 w-px bg-slate-200" aria-hidden="true" />

          {isAuthenticated ? (
            <>
              <Link
                to={dashboardPath}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold text-white shadow-2xs transition ${
                  userProfile.role === 'user'
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-indigo-600 hover:bg-indigo-700'
                }`}
              >
                {userProfile.role === 'user' ? (
                  <>
                    <FileUp className="h-3.5 w-3.5" />
                    <span>Upload Demand Letter</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>Dashboard</span>
                  </>
                )}
              </Link>
              <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700">
                {userProfile.role === 'super_admin' ? (
                  <Crown className="h-3.5 w-3.5 text-amber-600" />
                ) : userProfile.role === 'admin' ? (
                  <ShieldCheck className="h-3.5 w-3.5 text-indigo-600" />
                ) : (
                  <UserIcon className="h-3.5 w-3.5 text-rose-600" />
                )}
                <span className="max-w-[140px] truncate">
                  {userProfile.name || userProfile.email}
                </span>
                <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-slate-700">
                  {userProfile.role.replace('_', ' ')}
                </span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Logout</span>
              </button>
            </>
          ) : (
            <>
              <Link
                to="/user/login"
                className="rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-rose-700"
              >
                User Portal
              </Link>
              <Link
                to="/admin/login"
                className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
              >
                Admin Portal
              </Link>
            </>
          )}
        </nav>

        {/* Mobile Hamburger Button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label="Toggle navigation menu"
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-100 md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 pb-5 pt-3 shadow-lg md:hidden">
          <div className="flex flex-col gap-1.5">
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className="flex min-h-[44px] items-center rounded-xl px-3.5 text-sm font-semibold text-slate-800 hover:bg-slate-100"
            >
              Home
            </Link>
            <button
              type="button"
              onClick={() => handleSectionLink('donor-wall')}
              className="flex min-h-[44px] w-full items-center rounded-xl px-3.5 text-left text-sm font-semibold text-slate-800 hover:bg-slate-100"
            >
              Our Heroes
            </button>
            <button
              type="button"
              onClick={() => handleSectionLink('contact-nss')}
              className="flex min-h-[44px] w-full items-center rounded-xl px-3.5 text-left text-sm font-semibold text-slate-800 hover:bg-slate-100"
            >
              Contact ITM NSS
            </button>

            <div className="my-2 border-t border-slate-100" />

            {isAuthenticated ? (
              <>
                <div className="flex min-h-[44px] items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-semibold text-slate-800">
                  <span className="flex min-w-0 items-center gap-2">
                    {userProfile.role === 'super_admin' ? (
                      <Crown className="h-4 w-4 shrink-0 text-amber-600" />
                    ) : userProfile.role === 'admin' ? (
                      <ShieldCheck className="h-4 w-4 shrink-0 text-indigo-600" />
                    ) : (
                      <UserIcon className="h-4 w-4 shrink-0 text-rose-600" />
                    )}
                    <span className="truncate">{userProfile.name || userProfile.email}</span>
                  </span>
                  <span className="ml-2 shrink-0 rounded bg-slate-200 px-2 py-0.5 text-[10px] uppercase text-slate-700">
                    {userProfile.role.replace('_', ' ')}
                  </span>
                </div>
                <Link
                  to={dashboardPath}
                  onClick={() => setMobileOpen(false)}
                  className={`mt-1 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold text-white ${
                    userProfile.role === 'user'
                      ? 'bg-rose-600 hover:bg-rose-700'
                      : 'bg-indigo-600 hover:bg-indigo-700'
                  }`}
                >
                  {userProfile.role === 'user' ? (
                    <>
                      <FileUp className="h-4 w-4 shrink-0" />
                      <span>Upload Demand Letter</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="h-4 w-4 shrink-0" />
                      <span>Open Dashboard</span>
                    </>
                  )}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="mt-1 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 text-sm font-semibold text-rose-700"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Logout</span>
                </button>
              </>
            ) : (
              <div className="grid grid-cols-1 gap-2 pt-1">
                <Link
                  to="/user/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex min-h-[44px] items-center justify-center rounded-xl bg-rose-600 px-4 text-sm font-semibold text-white"
                >
                  User Portal (Request Blood)
                </Link>
                <Link
                  to="/admin/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex min-h-[44px] items-center justify-center rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white"
                >
                  Admin Portal
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
