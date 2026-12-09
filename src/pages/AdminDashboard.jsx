import { ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getTodayISTDateString } from '../utils/letterMatcher';
import AdminVerificationWorkspace from '../components/AdminVerificationWorkspace';

export default function AdminDashboard() {
  const { userProfile } = useAuth();
  const todayIST = getTodayISTDateString();

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="mb-6 sm:mb-7">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
          <span>ITM NSS Approved Admin Console</span>
        </div>
        <h1 className="mt-2 text-xl font-bold text-slate-900 sm:text-2xl">
          Blood Demand Verification, Certificates &amp; Gallery
        </h1>
        <p className="mt-0.5 break-words text-sm text-slate-600">
          Signed in as{' '}
          <span className="font-semibold text-slate-800">
            {userProfile?.name || userProfile?.email}
          </span>{' '}
          • IST Date: <span className="font-mono font-semibold text-slate-800">{todayIST}</span>
        </p>
      </div>

      <AdminVerificationWorkspace />
    </div>
  );
}
