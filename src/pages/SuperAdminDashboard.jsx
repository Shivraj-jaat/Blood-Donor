import { useEffect, useMemo, useState } from 'react';
import {
  collection,
  doc,
  onSnapshot,
  query,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  AlertTriangle,
  CheckCircle2,
  Crown,
  Loader2,
  ShieldCheck,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { db } from '../firebase/config';
import { getTodayISTDateString } from '../utils/letterMatcher';
import AdminVerificationWorkspace from '../components/AdminVerificationWorkspace';

const ADMIN_FILTER_TABS = [
  { id: 'pending', label: 'Pending' },
  { id: 'approved', label: 'Approved' },
  { id: 'rejected', label: 'Rejected' },
  { id: 'all', label: 'All Admins' },
];

const APPROVAL_BADGE_STYLES = {
  pending: 'bg-amber-100 text-amber-800 border-amber-200',
  approved: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  rejected: 'bg-rose-100 text-rose-800 border-rose-200',
};

export default function SuperAdminDashboard() {
  const { user, userProfile } = useAuth();
  const [mainTab, setMainTab] = useState('approvals'); // 'approvals' | 'operations'
  const [adminUsers, setAdminUsers] = useState([]);
  const [loadingAdmins, setLoadingAdmins] = useState(true);
  const [adminFilter, setAdminFilter] = useState('pending');
  const [updatingUid, setUpdatingUid] = useState(null);
  const [error, setError] = useState('');

  const todayIST = getTodayISTDateString();

  useEffect(() => {
    if (!db) return undefined;

    const adminsQuery = query(collection(db, 'users'), where('role', '==', 'admin'));
    const unsubscribe = onSnapshot(
      adminsQuery,
      (snapshot) => {
        const list = snapshot.docs.map((d) => ({
          uid: d.id,
          ...d.data(),
        }));
        list.sort((a, b) => {
          const tA = a.createdAt?.toMillis?.() ?? 0;
          const tB = b.createdAt?.toMillis?.() ?? 0;
          return tB - tA;
        });
        setAdminUsers(list);
        setLoadingAdmins(false);
      },
      (err) => {
        console.error('Failed to fetch admin accounts:', err);
        setError('Unable to load admin approval queue. Check Firestore permissions.');
        setLoadingAdmins(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const pendingAdminsCount = useMemo(
    () => adminUsers.filter((a) => a.approvalStatus === 'pending').length,
    [adminUsers]
  );

  const filteredAdmins = useMemo(() => {
    if (adminFilter === 'all') return adminUsers;
    return adminUsers.filter((a) => (a.approvalStatus || 'pending') === adminFilter);
  }, [adminUsers, adminFilter]);

  async function handleUpdateApproval(targetAdmin, nextStatus) {
    const actionWord = nextStatus === 'approved' ? 'approve' : 'reject/revoke';
    if (
      !window.confirm(
        `Are you sure you want to ${actionWord} admin access for ${targetAdmin.name} (${targetAdmin.email})?`
      )
    ) {
      return;
    }

    setError('');
    setUpdatingUid(targetAdmin.uid);
    try {
      await updateDoc(doc(db, 'users', targetAdmin.uid), {
        approvalStatus: nextStatus,
        approvedBy: user.uid,
      });
    } catch (err) {
      console.error('Failed to update admin approval:', err);
      setError(err.message || 'Could not update admin approval status.');
    } finally {
      setUpdatingUid(null);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      {/* Header */}
      <div className="mb-6 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold text-amber-300">
            <Crown className="h-3.5 w-3.5 shrink-0" />
            <span>ITM NSS Super Admin Console</span>
          </div>
          <h1 className="mt-2 text-xl font-bold text-slate-900 sm:text-2xl">
            Super Admin Governance &amp; Operations
          </h1>
          <p className="mt-0.5 break-words text-sm text-slate-600">
            Signed in as{' '}
            <span className="font-semibold text-slate-800">
              {userProfile?.name || userProfile?.email}
            </span>{' '}
            • IST Date: <span className="font-mono font-semibold text-slate-800">{todayIST}</span>
          </p>
        </div>

        {/* Horizontally Scrollable Main Tabs on Mobile */}
        <div className="flex gap-2 overflow-x-auto whitespace-nowrap pb-1">
          <button
            type="button"
            onClick={() => setMainTab('approvals')}
            className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition sm:text-sm ${
              mainTab === 'approvals'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            <UserCheck className="h-4 w-4 shrink-0" />
            <span>Admin Approvals</span>
            {pendingAdminsCount > 0 && (
              <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-extrabold text-slate-950">
                {pendingAdminsCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setMainTab('operations')}
            className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition sm:text-sm ${
              mainTab === 'operations'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>Requests, Certificates &amp; Gallery</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-6 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span className="break-words">{error}</span>
        </div>
      )}

      {mainTab === 'operations' ? (
        <AdminVerificationWorkspace />
      ) : (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0">
              <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                <Users className="h-5 w-5 shrink-0 text-indigo-600" />
                <span>Admin Approval Queue</span>
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Approve or reject ITM NSS Admin signups before they can access verification tools.
              </p>
            </div>

            <div className="flex gap-2 overflow-x-auto whitespace-nowrap pb-1">
              {ADMIN_FILTER_TABS.map((tab) => {
                const count =
                  tab.id === 'all'
                    ? adminUsers.length
                    : adminUsers.filter((a) => (a.approvalStatus || 'pending') === tab.id).length;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setAdminFilter(tab.id)}
                    className={`min-h-[40px] shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                      adminFilter === tab.id
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {tab.label} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          {loadingAdmins ? (
            <div className="flex items-center justify-center py-16 text-slate-500">
              <Loader2 className="mr-2 h-5 w-5 animate-spin text-indigo-600" />
              <span className="text-sm">Loading admin accounts...</span>
            </div>
          ) : filteredAdmins.length === 0 ? (
            <div className="py-16 text-center text-sm text-slate-500">
              No admin accounts in the &quot;{adminFilter}&quot; state.
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              {filteredAdmins.map((admin) => {
                const status = admin.approvalStatus || 'pending';
                const badgeClass =
                  APPROVAL_BADGE_STYLES[status] || APPROVAL_BADGE_STYLES.pending;
                return (
                  <div
                    key={admin.uid}
                    className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="break-words text-base font-bold text-slate-900">
                          {admin.name}
                        </h3>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${badgeClass}`}
                        >
                          {status}
                        </span>
                      </div>
                      <p className="mt-0.5 break-all text-xs text-slate-600">{admin.email}</p>
                      <p className="mt-1 break-all font-mono text-[11px] text-slate-400">
                        UID: {admin.uid}
                        {admin.approvedBy ? ` • Actioned by: ${admin.approvedBy}` : ''}
                      </p>
                    </div>

                    <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                      {status !== 'approved' && (
                        <button
                          type="button"
                          disabled={updatingUid === admin.uid}
                          onClick={() => handleUpdateApproval(admin, 'approved')}
                          className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50 sm:w-auto"
                        >
                          <CheckCircle2 className="h-4 w-4 shrink-0" />
                          <span>Approve</span>
                        </button>
                      )}
                      {status !== 'rejected' && (
                        <button
                          type="button"
                          disabled={updatingUid === admin.uid}
                          onClick={() => handleUpdateApproval(admin, 'rejected')}
                          className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50 sm:w-auto"
                        >
                          <XCircle className="h-4 w-4 shrink-0" />
                          <span>{status === 'approved' ? 'Revoke Access' : 'Reject'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
