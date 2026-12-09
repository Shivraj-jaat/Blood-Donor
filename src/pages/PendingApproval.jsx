import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, LogOut, RefreshCw, ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function PendingApproval() {
  const { userProfile, refreshProfile, logout } = useAuth();
  const navigate = useNavigate();
  const [checking, setChecking] = useState(false);

  const isRejected = userProfile?.approvalStatus === 'rejected';

  useEffect(() => {
    if (userProfile?.role === 'super_admin') {
      navigate('/super-admin/dashboard', { replace: true });
    } else if (
      userProfile?.role === 'admin' &&
      userProfile?.approvalStatus === 'approved'
    ) {
      navigate('/admin/dashboard', { replace: true });
    }
  }, [userProfile, navigate]);

  async function handleRefresh() {
    setChecking(true);
    try {
      await refreshProfile();
    } finally {
      setChecking(false);
    }
  }

  async function handleLogout() {
    await logout();
    navigate('/admin/login', { replace: true });
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-lg flex-col justify-center px-4 py-8">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm sm:p-8">
        <div
          className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl ${
            isRejected ? 'bg-rose-100 text-rose-600' : 'bg-amber-100 text-amber-600'
          }`}
        >
          {isRejected ? (
            <ShieldAlert className="h-7 w-7" />
          ) : (
            <Clock className="h-7 w-7" />
          )}
        </div>

        <span
          className={`mt-4 inline-block rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${
            isRejected
              ? 'bg-rose-50 text-rose-700'
              : 'bg-amber-50 text-amber-800'
          }`}
        >
          Status: {userProfile?.approvalStatus || 'pending'}
        </span>

        <h1 className="mt-3 text-2xl font-bold text-slate-900">
          {isRejected
            ? 'Admin Access Not Approved'
            : 'Pending Super Admin Approval'}
        </h1>

        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          {isRejected
            ? 'Your ITM NSS Admin request has been rejected or revoked by the Super Admin. Please contact the ITM NSS Coordinator if you believe this is an error.'
            : 'Your admin account has been created and is waiting for approval from the ITM NSS Super Admin. Once approved, you will automatically gain access to the verification dashboard.'}
        </p>

        <div className="mt-5 rounded-xl bg-slate-50 p-3.5 text-left text-xs text-slate-600">
          <p className="break-words">
            <span className="font-semibold text-slate-800">Account:</span>{' '}
            {userProfile?.name} (<span className="break-all">{userProfile?.email}</span>)
          </p>
          <p className="mt-1">
            <span className="font-semibold text-slate-800">Role:</span>{' '}
            {userProfile?.role}
          </p>
        </div>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          {!isRejected && (
            <button
              type="button"
              disabled={checking}
              onClick={handleRefresh}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
            >
              <RefreshCw className={`h-4 w-4 ${checking ? 'animate-spin' : ''}`} />
              <span>{checking ? 'Checking...' : 'Check Approval Status'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );
}
