import { useEffect, useMemo, useState } from 'react';
import {
  collection,
  doc,
  onSnapshot,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import {
  AlertTriangle,
  Award,
  Calendar,
  CheckCircle2,
  Clock,
  FileSearch,
  Hospital,
  Image as ImageIcon,
  Layers,
  Loader2,
  Search,
} from 'lucide-react';
import { db } from '../firebase/config';
import { getISTDateString, getTodayISTDateString } from '../utils/letterMatcher';
import StatusBadge from './StatusBadge';
import LetterVerificationPanel from './LetterVerificationPanel';
import DonorGalleryManager from './DonorGalleryManager';

const FILTER_TABS = [
  { id: 'all', label: 'All Requests' },
  { id: 'pending_review', label: 'Pending Review' },
  { id: 'duplicates', label: 'Duplicate Alerts' },
  { id: 'verified', label: 'Verified' },
  { id: 'mismatch_flagged', label: 'Mismatch Flagged' },
];

export default function AdminVerificationWorkspace() {
  const [sectionTab, setSectionTab] = useState('requests'); // 'requests' | 'gallery'
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRequestId, setSelectedRequestId] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);

  const todayIST = getTodayISTDateString();

  useEffect(() => {
    if (!db) return undefined;

    const unsubscribe = onSnapshot(
      collection(db, 'blood_requests'),
      (snapshot) => {
        const docs = snapshot.docs.map((docSnap) => ({
          id: docSnap.id,
          ...docSnap.data(),
        }));
        docs.sort((a, b) => {
          const tA = a.createdAt?.toMillis?.() ?? 0;
          const tB = b.createdAt?.toMillis?.() ?? 0;
          return tB - tA;
        });
        setRequests(docs);
        setLoading(false);
      },
      (err) => {
        console.error('Failed to load blood requests:', err);
        setError('Failed to load blood demand requests. Check Firestore permissions.');
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const requestsById = useMemo(() => {
    const map = new Map();
    requests.forEach((r) => map.set(r.id, r));
    return map;
  }, [requests]);

  const certificatesIssuedToday = useMemo(() => {
    return requests.filter((req) => {
      if (!req.certificateIssuedToday) return false;
      const issuedDate = getISTDateString(req.certificateIssuedAt);
      return issuedDate === todayIST;
    });
  }, [requests, todayIST]);

  const duplicateCount = useMemo(
    () => requests.filter((r) => r.isDuplicateFlag).length,
    [requests]
  );

  const pendingCount = useMemo(
    () => requests.filter((r) => r.verificationStatus === 'pending_review').length,
    [requests]
  );

  const filteredRequests = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return requests.filter((req) => {
      if (activeFilter === 'duplicates' && !req.isDuplicateFlag) return false;
      if (
        activeFilter !== 'all' &&
        activeFilter !== 'duplicates' &&
        req.verificationStatus !== activeFilter
      ) {
        return false;
      }

      if (!q) return true;
      return (
        (req.patientName || '').toLowerCase().includes(q) ||
        (req.hospitalName || '').toLowerCase().includes(q) ||
        (req.requesterEmail || '').toLowerCase().includes(q) ||
        (req.bloodGroup || '').toLowerCase().includes(q) ||
        req.id.toLowerCase().includes(q)
      );
    });
  }, [requests, activeFilter, searchTerm]);

  const selectedRequest = selectedRequestId ? requestsById.get(selectedRequestId) : null;

  async function handleSaveStatus(requestId, verificationStatus, adminNotes) {
    setError('');
    setUpdatingId(requestId);
    try {
      await updateDoc(doc(db, 'blood_requests', requestId), {
        verificationStatus,
        adminNotes: adminNotes.trim(),
      });
    } catch (err) {
      console.error('Error updating verification status:', err);
      setError(err.message || 'Could not update verification status.');
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleToggleCertificate(req) {
    setError('');
    setUpdatingId(req.id);
    try {
      const nextIssued = !req.certificateIssuedToday;
      await updateDoc(doc(db, 'blood_requests', req.id), {
        certificateIssuedToday: nextIssued,
        certificateIssuedAt: nextIssued ? serverTimestamp() : null,
      });
    } catch (err) {
      console.error('Error toggling certificate status:', err);
      setError(err.message || 'Could not update certificate status.');
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Horizontally Scrollable Main Workspace Tabs */}
      <div className="flex gap-2 overflow-x-auto whitespace-nowrap pb-2">
        <button
          type="button"
          onClick={() => setSectionTab('requests')}
          className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition sm:text-sm ${
            sectionTab === 'requests'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
          }`}
        >
          <FileSearch className="h-4 w-4 shrink-0" />
          <span>Blood Requests &amp; Certificates</span>
        </button>
        <button
          type="button"
          onClick={() => setSectionTab('gallery')}
          className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition sm:text-sm ${
            sectionTab === 'gallery'
              ? 'bg-rose-600 text-white shadow-xs'
              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
          }`}
        >
          <ImageIcon className="h-4 w-4 shrink-0" />
          <span>Donor Gallery Manager</span>
        </button>
      </div>

      {/* 4-Column Responsive Summary KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Total Requests
            </span>
            <Layers className="h-4 w-4 text-slate-400" />
          </div>
          <span className="mt-1 block text-2xl font-extrabold text-slate-900">
            {requests.length}
          </span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Pending Review
            </span>
            <Clock className="h-4 w-4 text-amber-500" />
          </div>
          <span className="mt-1 block text-2xl font-extrabold text-amber-600">
            {pendingCount}
          </span>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-amber-800">
              Duplicate Alerts
            </span>
            <AlertTriangle className="h-4 w-4 text-amber-600" />
          </div>
          <span className="mt-1 block text-2xl font-extrabold text-amber-700">
            {duplicateCount}
          </span>
        </div>

        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-indigo-800">
              Issued Today
            </span>
            <Award className="h-4 w-4 text-indigo-600" />
          </div>
          <span className="mt-1 block text-2xl font-extrabold text-indigo-700">
            {certificatesIssuedToday.length}
          </span>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span className="break-words">{error}</span>
        </div>
      )}

      {sectionTab === 'gallery' ? (
        <DonorGalleryManager />
      ) : (
        <>
          {/* Certificates Issued Today Tracker */}
          <section className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50/80 to-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-3 sm:items-center">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white">
                  <Award className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                      Certificates Issued Today
                    </h2>
                    <span className="rounded-full bg-indigo-600 px-2.5 py-0.5 text-xs font-bold text-white">
                      {certificatesIssuedToday.length} Today ({todayIST})
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Requests marked with a certificate issued on today&apos;s IST date ({todayIST}).
                  </p>
                </div>
              </div>
            </div>

            {certificatesIssuedToday.length === 0 ? (
              <div className="mt-4 rounded-xl border border-dashed border-indigo-200 bg-white/80 p-4 text-center text-xs text-slate-500">
                No certificates issued today yet. Verify a request below and click{' '}
                <span className="font-semibold text-indigo-700">&quot;Issue Certificate&quot;</span>.
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {certificatesIssuedToday.map((certReq) => (
                  <div
                    key={certReq.id}
                    className="flex min-w-0 flex-col justify-between rounded-xl border border-indigo-200 bg-white p-3.5 shadow-2xs"
                  >
                    <div className="min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="break-words font-bold text-slate-900">
                          {certReq.patientName}
                        </h3>
                        <span className="shrink-0 rounded bg-rose-100 px-2 py-0.5 text-[11px] font-bold text-rose-800">
                          {certReq.bloodGroup} • {certReq.units}u
                        </span>
                      </div>
                      <p className="mt-1 break-words text-xs text-slate-600">
                        {certReq.hospitalName}
                      </p>
                      <p className="mt-1 flex items-center gap-1 text-[11px] text-indigo-700">
                        <Clock className="h-3 w-3 shrink-0" />
                        <span>
                          Issued at:{' '}
                          {certReq.certificateIssuedAt?.toDate
                            ? certReq.certificateIssuedAt.toDate().toLocaleTimeString('en-IN', {
                                timeZone: 'Asia/Kolkata',
                                hour: '2-digit',
                                minute: '2-digit',
                              })
                            : 'Just now'}{' '}
                          IST
                        </span>
                      </p>
                    </div>
                    <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2 text-xs">
                      <button
                        type="button"
                        onClick={() => setSelectedRequestId(certReq.id)}
                        className="min-h-[36px] px-1 font-semibold text-indigo-600 hover:underline"
                      >
                        Inspect
                      </button>
                      <button
                        type="button"
                        disabled={updatingId === certReq.id}
                        onClick={() => handleToggleCertificate(certReq)}
                        className="min-h-[36px] px-1 font-semibold text-rose-600 hover:underline disabled:opacity-50"
                      >
                        Revoke
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Blood Requests Queue */}
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
            <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex gap-2 overflow-x-auto whitespace-nowrap pb-1">
                {FILTER_TABS.map((tab) => {
                  const active = activeFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveFilter(tab.id)}
                      className={`min-h-[40px] shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                        active
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {tab.label}
                      {tab.id === 'duplicates' && duplicateCount > 0
                        ? ` (${duplicateCount})`
                        : ''}
                    </button>
                  );
                })}
              </div>

              <div className="relative w-full lg:w-72">
                <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search patient, hospital, email..."
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-base focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 sm:text-sm"
                />
              </div>
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-16 text-slate-500">
                <Loader2 className="mr-2 h-5 w-5 animate-spin text-indigo-600" />
                <span className="text-sm">Loading demand requests...</span>
              </div>
            ) : filteredRequests.length === 0 ? (
              <div className="py-16 text-center text-sm text-slate-500">
                No blood demand requests match the current filter.
              </div>
            ) : (
              <>
                {/* Mobile & Tablet Card Layout (< lg) */}
                <div className="mt-5 space-y-4 lg:hidden">
                  {filteredRequests.map((req) => {
                    const duplicateDocs = (req.duplicateOfIds || [])
                      .map((id) => requestsById.get(id))
                      .filter(Boolean);
                    const issuedToday =
                      req.certificateIssuedToday &&
                      getISTDateString(req.certificateIssuedAt) === todayIST;

                    return (
                      <div
                        key={req.id}
                        className={`min-w-0 rounded-xl border p-4 transition ${
                          req.isDuplicateFlag
                            ? 'border-amber-300 bg-amber-50/40'
                            : 'border-slate-200 bg-white'
                        }`}
                      >
                        {req.isDuplicateFlag && (
                          <div className="mb-3 space-y-2 rounded-lg border border-amber-300 bg-amber-100/80 p-3 text-xs text-amber-950">
                            <div className="flex items-start gap-2 font-semibold">
                              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                              <span className="min-w-0 break-words">
                                DUPLICATE ALERT: Matches {req.duplicateOfIds?.length || 1} existing
                                record(s) for <span className="underline">{req.patientName}</span> on{' '}
                                {req.date} at {req.hospitalName}
                              </span>
                            </div>
                            {duplicateDocs.length > 0 && (
                              <div className="flex flex-wrap gap-1.5">
                                {duplicateDocs.map((dup) => (
                                  <button
                                    key={dup.id}
                                    type="button"
                                    onClick={() => setSelectedRequestId(dup.id)}
                                    className="min-h-[32px] rounded bg-white px-2.5 py-1 font-mono text-[11px] font-semibold text-amber-900 shadow-2xs hover:bg-amber-50"
                                  >
                                    Inspect #{dup.id.slice(0, 6)} ({dup.verificationStatus})
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        )}

                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h3 className="break-words text-base font-bold text-slate-900">
                              {req.patientName}
                            </h3>
                            <div className="mt-1 flex flex-wrap items-center gap-1.5">
                              <span className="rounded-md bg-rose-100 px-2 py-0.5 text-xs font-bold text-rose-800">
                                {req.bloodGroup} • {req.units} {req.units === 1 ? 'Unit' : 'Units'}
                              </span>
                              <StatusBadge status={req.verificationStatus} />
                              {issuedToday && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-semibold text-indigo-800">
                                  <Award className="h-3 w-3" />
                                  Issued Today
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="mt-2.5 space-y-1 text-xs text-slate-600">
                          <p className="flex items-start gap-1.5 break-words">
                            <Hospital className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                            <span>{req.hospitalName}</span>
                          </p>
                          <p className="flex items-center gap-1.5">
                            <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                            <span>{req.date}</span>
                          </p>
                          <p className="break-all text-slate-500">
                            Requester: {req.requesterEmail}
                          </p>
                        </div>

                        {req.adminNotes && (
                          <p className="mt-2 break-words rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                            <span className="font-semibold">Notes:</span> {req.adminNotes}
                          </p>
                        )}

                        <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                          <button
                            type="button"
                            onClick={() => setSelectedRequestId(req.id)}
                            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
                          >
                            <FileSearch className="h-3.5 w-3.5 shrink-0" />
                            <span>Verify &amp; Match Letter</span>
                          </button>

                          {req.verificationStatus === 'verified' ? (
                            <button
                              type="button"
                              disabled={updatingId === req.id}
                              onClick={() => handleToggleCertificate(req)}
                              className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition disabled:opacity-50 ${
                                req.certificateIssuedToday
                                  ? 'border border-indigo-300 bg-indigo-50 text-indigo-800'
                                  : 'bg-indigo-600 text-white'
                              }`}
                            >
                              <Award className="h-3.5 w-3.5 shrink-0" />
                              <span>
                                {req.certificateIssuedToday
                                  ? 'Revoke Certificate'
                                  : 'Issue Certificate'}
                              </span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={updatingId === req.id}
                              onClick={() =>
                                handleSaveStatus(req.id, 'verified', req.adminNotes || '')
                              }
                              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100 disabled:opacity-50"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                              <span>Quick Verify</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Desktop Structured Table Layout (lg+) */}
                <div className="mt-5 hidden overflow-x-auto lg:block">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        <th className="px-4 py-3">Patient &amp; Blood</th>
                        <th className="px-4 py-3">Hospital &amp; Date</th>
                        <th className="px-4 py-3">Requester &amp; Alerts</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="sticky right-0 bg-slate-50/95 px-4 py-3 text-right">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredRequests.map((req) => {
                        const duplicateDocs = (req.duplicateOfIds || [])
                          .map((id) => requestsById.get(id))
                          .filter(Boolean);
                        const issuedToday =
                          req.certificateIssuedToday &&
                          getISTDateString(req.certificateIssuedAt) === todayIST;

                        return (
                          <tr
                            key={req.id}
                            className={
                              req.isDuplicateFlag
                                ? 'bg-amber-50/40 hover:bg-amber-50/70'
                                : 'hover:bg-slate-50/70'
                            }
                          >
                            <td className="px-4 py-3.5 align-top">
                              <div className="font-bold text-slate-900">{req.patientName}</div>
                              <span className="mt-1 inline-block rounded-md bg-rose-100 px-2 py-0.5 text-xs font-bold text-rose-800">
                                {req.bloodGroup} • {req.units}{' '}
                                {req.units === 1 ? 'Unit' : 'Units'}
                              </span>
                            </td>

                            <td className="px-4 py-3.5 align-top text-xs text-slate-700">
                              <div className="font-medium text-slate-900">{req.hospitalName}</div>
                              <div className="mt-1 flex items-center gap-1 text-slate-500">
                                <Calendar className="h-3.5 w-3.5" />
                                <span>{req.date}</span>
                              </div>
                            </td>

                            <td className="max-w-xs px-4 py-3.5 align-top text-xs">
                              <div className="break-all text-slate-600">{req.requesterEmail}</div>
                              {req.isDuplicateFlag && (
                                <div className="mt-1.5 rounded-lg border border-amber-300 bg-amber-100/90 p-2 text-[11px] text-amber-950">
                                  <div className="flex items-center gap-1 font-bold">
                                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-700" />
                                    <span>
                                      Duplicate ({req.duplicateOfIds?.length || 1} match)
                                    </span>
                                  </div>
                                  <div className="mt-1 flex flex-wrap gap-1">
                                    {duplicateDocs.map((dup) => (
                                      <button
                                        key={dup.id}
                                        type="button"
                                        onClick={() => setSelectedRequestId(dup.id)}
                                        className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-amber-900 hover:bg-amber-50"
                                      >
                                        #{dup.id.slice(0, 6)}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              )}
                              {req.adminNotes && (
                                <p className="mt-1 break-words text-[11px] text-slate-500">
                                  Note: {req.adminNotes}
                                </p>
                              )}
                            </td>

                            <td className="px-4 py-3.5 align-top">
                              <div className="flex flex-col items-start gap-1.5">
                                <StatusBadge status={req.verificationStatus} />
                                {issuedToday && (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-800">
                                    <Award className="h-3 w-3" />
                                    Issued Today
                                  </span>
                                )}
                              </div>
                            </td>

                            <td className="sticky right-0 bg-white/95 px-4 py-3.5 text-right align-top">
                              <div className="flex flex-wrap justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => setSelectedRequestId(req.id)}
                                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
                                >
                                  <FileSearch className="h-3.5 w-3.5" />
                                  <span>Verify Letter</span>
                                </button>
                                {req.verificationStatus === 'verified' ? (
                                  <button
                                    type="button"
                                    disabled={updatingId === req.id}
                                    onClick={() => handleToggleCertificate(req)}
                                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition disabled:opacity-50 ${
                                      req.certificateIssuedToday
                                        ? 'border border-indigo-300 bg-indigo-50 text-indigo-800 hover:bg-indigo-100'
                                        : 'bg-indigo-600 text-white hover:bg-indigo-700'
                                    }`}
                                  >
                                    <Award className="h-3.5 w-3.5" />
                                    <span>
                                      {req.certificateIssuedToday ? 'Revoke' : 'Issue Cert'}
                                    </span>
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={updatingId === req.id}
                                    onClick={() =>
                                      handleSaveStatus(req.id, 'verified', req.adminNotes || '')
                                    }
                                    className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100 disabled:opacity-50"
                                  >
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    <span>Verify</span>
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>
        </>
      )}

      {selectedRequest && (
        <LetterVerificationPanel
          request={selectedRequest}
          allRequests={requests}
          duplicateMatches={(selectedRequest.duplicateOfIds || [])
            .map((id) => requestsById.get(id))
            .filter(Boolean)}
          onSelectRequest={setSelectedRequestId}
          onClose={() => setSelectedRequestId(null)}
          onSaveStatus={handleSaveStatus}
          onToggleCertificate={handleToggleCertificate}
        />
      )}
    </div>
  );
}
