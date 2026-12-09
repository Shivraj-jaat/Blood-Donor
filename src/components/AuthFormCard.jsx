import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Crown,
  Loader2,
  LogIn,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getHomePathForProfile } from './ProtectedRoute';

export default function AuthFormCard({ role, mode }) {
  const isSignup = mode === 'signup';
  const isSuperAdmin = role === 'super_admin';
  const isAdminPortal = role === 'admin' || isSuperAdmin;
  const navigate = useNavigate();
  const { signupWithRole, loginWithRole, isFirebaseConfigured } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const portalTitle = isSuperAdmin
    ? 'Super Admin Console'
    : isAdminPortal
      ? 'ITM NSS Admin Portal'
      : 'Blood Requester Portal';
  const actionTitle = isSignup ? 'Create Account' : 'Sign In';

  const alternatePath =
    role === 'admin'
      ? isSignup
        ? '/admin/login'
        : '/admin/signup'
      : role === 'user'
        ? isSignup
          ? '/user/login'
          : '/user/signup'
        : '/admin/login';

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!isFirebaseConfigured) {
      setError(
        'Firebase environment variables are not configured. Fill in your .env file and restart the dev server.'
      );
      return;
    }

    if (isSignup && !name.trim()) {
      setError('Full name is required.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      let result;
      if (isSignup) {
        result = await signupWithRole({ name, email, password, role });
      } else {
        result = await loginWithRole({ email, password, expectedPortal: role });
      }
      navigate(getHomePathForProfile(result.profile), { replace: true });
    } catch (err) {
      setError(err.message || 'Authentication failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-md flex-col justify-center px-4 py-8">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="mb-6 flex items-center gap-3">
          <div
            className={`flex h-11 w-11 items-center justify-center rounded-xl text-white ${
              isSuperAdmin
                ? 'bg-slate-900'
                : isAdminPortal
                  ? 'bg-indigo-600'
                  : 'bg-rose-600'
            }`}
          >
            {isSuperAdmin ? (
              <Crown className="h-6 w-6" />
            ) : isAdminPortal ? (
              <ShieldCheck className="h-6 w-6" />
            ) : isSignup ? (
              <UserPlus className="h-6 w-6" />
            ) : (
              <LogIn className="h-6 w-6" />
            )}
          </div>
          <div>
            <span
              className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider ${
                isSuperAdmin
                  ? 'bg-slate-100 text-slate-800'
                  : isAdminPortal
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'bg-rose-50 text-rose-700'
              }`}
            >
              {isSuperAdmin
                ? 'Super Admin Access'
                : isAdminPortal
                  ? 'NSS Admin Access'
                  : 'Requester Access'}
            </span>
            <h1 className="mt-0.5 text-xl font-bold text-slate-900">
              {portalTitle} — {actionTitle}
            </h1>
          </div>
        </div>

        {isSignup && role === 'admin' && (
          <div className="mb-4 rounded-xl border border-indigo-200 bg-indigo-50/70 p-3 text-xs text-indigo-900">
            New Admin accounts require <strong>Super Admin approval</strong> before accessing the
            verification dashboard.
          </div>
        )}

        {error && (
          <div className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {isSignup && (
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Full Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={isAdminPortal ? 'NSS Coordinator Name' : 'Your Full Name'}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base text-slate-900 focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-500/20"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={isAdminPortal ? 'coordinator@itm.edu.in' : 'requester@example.com'}
              className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base text-slate-900 focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-500/20"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base text-slate-900 focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-500/20"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className={`flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-60 ${
              isSuperAdmin
                ? 'bg-slate-900 hover:bg-slate-800'
                : isAdminPortal
                  ? 'bg-indigo-600 hover:bg-indigo-700'
                  : 'bg-rose-600 hover:bg-rose-700'
            }`}
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{submitting ? 'Please wait...' : actionTitle}</span>
          </button>
        </form>

        <div className="mt-6 space-y-2 border-t border-slate-100 pt-4 text-center text-xs text-slate-600">
          {!isSuperAdmin && (
            <p>
              {isSignup ? 'Already have an account?' : "Don't have an account?"}{' '}
              <Link
                to={alternatePath}
                className={`font-semibold underline ${
                  isAdminPortal ? 'text-indigo-600' : 'text-rose-600'
                }`}
              >
                {isSignup ? 'Sign in here' : 'Create one here'}
              </Link>
            </p>
          )}
          <p>
            {isAdminPortal ? 'Need to request blood?' : 'Are you an ITM NSS Admin?'}{' '}
            <Link
              to={isAdminPortal ? '/user/login' : '/admin/login'}
              className="font-semibold text-slate-800 underline"
            >
              {isAdminPortal ? 'Go to User Login' : 'Go to Admin Login'}
            </Link>
          </p>
          {role === 'admin' && (
            <p>
              Super Admin?{' '}
              <Link to="/super-admin/login" className="font-semibold text-slate-800 underline">
                Super Admin Login
              </Link>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
