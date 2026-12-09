import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Database,
  ExternalLink,
  FileText,
  SearchCheck,
  X,
  XCircle,
} from 'lucide-react';
import {
  compareManualEntryWithForm,
  findDatabaseMatches,
} from '../utils/letterMatcher';
import { dataUrlToBlob, openFileInNewTab } from '../utils/fileStorageHelper';
import StatusBadge from './StatusBadge';

function isPdfRequest(req) {
  const type = (req?.fileType || '').toLowerCase();
  const name = (req?.fileName || '').toLowerCase();
  const url = (req?.letterUrl || '').toLowerCase();
  return type.includes('pdf') || name.endsWith('.pdf') || url.includes('.pdf');
}

function MatchPill({ matched, label }) {
  if (matched) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
        <CheckCircle2 className="h-3.5 w-3.5" />
        {label || 'Matched'}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-800">
      <XCircle className="h-3.5 w-3.5" />
      {label || 'Mismatch'}
    </span>
  );
}

export default function LetterVerificationPanel({
  request,
  allRequests = [],
  duplicateMatches = [],
  onSelectRequest,
  onClose,
  onSaveStatus,
  onToggleCertificate,
}) {
  const [notes, setNotes] = useState(request.adminNotes || '');
  const [saving, setSaving] = useState(false);

  // Manual cross-check inputs typed by admin while reading the letter
  const [manualPatient, setManualPatient] = useState('');
  const [manualDate, setManualDate] = useState('');
  const [manualHospital, setManualHospital] = useState('');

  const isPdf = isPdfRequest(request);
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState('');

  useEffect(() => {
    setNotes(request.adminNotes || '');
  }, [request.id, request.adminNotes]);

  useEffect(() => {
    setManualPatient('');
    setManualDate('');
    setManualHospital('');
  }, [request.id]);

  useEffect(() => {
    if (!isPdf || !request.letterUrl) {
      setPdfPreviewUrl('');
      return undefined;
    }
    if (request.letterUrl.startsWith('data:')) {
      const blob = dataUrlToBlob(request.letterUrl);
      const blobUrl = URL.createObjectURL(blob);
      setPdfPreviewUrl(blobUrl);
      return () => URL.revokeObjectURL(blobUrl);
    }
    setPdfPreviewUrl(request.letterUrl);
    return undefined;
  }, [isPdf, request.letterUrl]);

  // 1. Live Database Match against user's entered form values
  const dbMatchForRequest = useMemo(
    () => findDatabaseMatches(request, allRequests),
    [request, allRequests]
  );

  // 2. Live Manual Cross-Check (Admin typed values vs User Form AND vs Firestore DB)
  const hasManualInput = Boolean(
    manualPatient.trim() || manualDate.trim() || manualHospital.trim()
  );

  const manualVsForm = useMemo(() => {
    if (!hasManualInput) return null;
    return compareManualEntryWithForm(
      {
        patientName: manualPatient,
        date: manualDate,
        hospitalName: manualHospital,
      },
      request
    );
  }, [hasManualInput, manualPatient, manualDate, manualHospital, request]);

  const manualVsDatabase = useMemo(() => {
    if (!hasManualInput) return null;
    return findDatabaseMatches(
      {
        id: request.id,
        patientName: manualPatient,
        date: manualDate,
        hospitalName: manualHospital,
      },
      allRequests
    );
  }, [hasManualInput, request.id, manualPatient, manualDate, manualHospital, allRequests]);

  async function handleStatusDecision(newStatus) {
    setSaving(true);
    try {
      await onSaveStatus(request.id, newStatus, notes);
    } finally {
      setSaving(false);
    }
  }

  function handleFillFromForm() {
    setManualPatient(request.patientName || '');
    setManualDate(request.date || '');
    setManualHospital(request.hospitalName || '');
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-0 backdrop-blur-xs sm:p-4 lg:p-6">
      <div className="flex h-[100dvh] w-full max-w-6xl flex-col overflow-hidden rounded-none border border-slate-200 bg-white shadow-2xl sm:h-auto sm:max-h-[92dvh] sm:rounded-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-4 py-3.5 sm:items-center sm:px-6 sm:py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="break-words text-base font-bold text-slate-900 sm:text-lg">
                Demand Letter Verification — {request.patientName}
              </h2>
              <StatusBadge status={request.verificationStatus} />
              {request.isDuplicateFlag && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  Duplicate Flagged
                </span>
              )}
            </div>
            <p className="mt-0.5 break-all font-mono text-[11px] text-slate-500 sm:text-xs">
              Request ID: {request.id} • Requester: {request.requesterEmail}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            aria-label="Close verification panel"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Duplicate Warning Banner */}
        {request.isDuplicateFlag && (
          <div className="border-b border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950 sm:px-6">
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div className="min-w-0">
                <p className="font-bold">
                  Duplicate Entry Alert: Same Patient Name, Date &amp; Hospital Name found
                </p>
                <p className="mt-0.5 break-all text-amber-800">
                  Matching existing request IDs:{' '}
                  {(request.duplicateOfIds || []).map((id, idx) => {
                    const matched = duplicateMatches.find((m) => m.id === id);
                    return (
                      <span key={id} className="font-mono">
                        {idx > 0 ? ', ' : ''}
                        {id}
                        {matched ? ` (${matched.verificationStatus})` : ''}
                      </span>
                    );
                  })}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Side-by-Side Body */}
        <div className="grid flex-1 grid-cols-1 gap-0 overflow-y-auto lg:grid-cols-12">
          {/* Top/Left: Document Preview */}
          <div className="flex min-w-0 flex-col border-b border-slate-200 bg-slate-50 p-4 sm:p-5 lg:col-span-6 lg:border-b-0 lg:border-r">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-800">
                <FileText className="h-4 w-4 shrink-0 text-indigo-600" />
                <span>Uploaded Demand Letter Preview</span>
              </h3>
              {request.letterUrl && (
                <button
                  type="button"
                  onClick={() => openFileInNewTab(request.letterUrl)}
                  className="inline-flex min-h-[36px] items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
                >
                  <span>Open Original</span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                </button>
              )}
            </div>

            <div className="flex min-h-[260px] flex-1 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white p-2 sm:min-h-[360px]">
              {!request.letterUrl ? (
                <p className="text-sm text-slate-500">No document URL available.</p>
              ) : isPdf ? (
                <div className="flex h-full w-full flex-col">
                  <iframe
                    src={pdfPreviewUrl || request.letterUrl}
                    title={`Demand letter PDF for ${request.patientName}`}
                    className="h-[320px] w-full rounded-lg border border-slate-100 sm:h-[420px]"
                  />
                  <p className="mt-2 text-center text-xs text-slate-500">
                    PDF detected. Use the embedded viewer or{' '}
                    <button
                      type="button"
                      onClick={() => openFileInNewTab(request.letterUrl)}
                      className="font-semibold text-indigo-600 underline"
                    >
                      open the PDF in a new tab
                    </button>{' '}
                    for manual verification.
                  </p>
                </div>
              ) : (
                <img
                  src={request.letterUrl}
                  alt={`Demand letter for ${request.patientName}`}
                  className="max-h-[360px] w-full rounded-lg object-contain sm:max-h-[460px]"
                />
              )}
            </div>
          </div>

          {/* Bottom/Right: Entered Form Data + Database Match + Manual Cross-Check */}
          <div className="flex min-w-0 flex-col gap-5 p-4 sm:p-6 lg:col-span-6">
            {/* Entered Form Data */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                User Submitted Form Data
              </h3>
              <dl className="mt-3 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                <div className="min-w-0">
                  <dt className="text-xs text-slate-500">Patient Name</dt>
                  <dd className="break-words font-bold text-slate-900">{request.patientName}</dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-xs text-slate-500">Demand Date</dt>
                  <dd className="font-bold text-slate-900">{request.date}</dd>
                </div>
                <div className="min-w-0 sm:col-span-2">
                  <dt className="text-xs text-slate-500">Hospital Name</dt>
                  <dd className="break-words font-bold text-slate-900">{request.hospitalName}</dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-xs text-slate-500">Blood Group &amp; Units</dt>
                  <dd className="font-semibold text-rose-700">
                    {request.bloodGroup} — {request.units}{' '}
                    {request.units === 1 ? 'Unit' : 'Units'}
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-xs text-slate-500">File Name</dt>
                  <dd className="break-all text-xs font-medium text-slate-700">
                    {request.fileName || 'Uploaded file'}
                  </dd>
                </div>
              </dl>
            </div>

            {/* 1. Automatic Database Match Check */}
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                  <Database className="h-4 w-4 text-indigo-600" />
                  <span>Database Match Check</span>
                </h3>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    dbMatchForRequest.exactDuplicates.length > 0
                      ? 'bg-amber-100 text-amber-900'
                      : dbMatchForRequest.samePatientOther.length > 0 ||
                          dbMatchForRequest.sameHospitalSameDate.length > 0
                        ? 'bg-indigo-100 text-indigo-800'
                        : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  {dbMatchForRequest.status}
                </span>
              </div>

              {(dbMatchForRequest.exactDuplicates.length > 0 ||
                dbMatchForRequest.samePatientOther.length > 0 ||
                dbMatchForRequest.sameHospitalSameDate.length > 0) && (
                <div className="mt-3 space-y-2 text-xs">
                  {dbMatchForRequest.exactDuplicates.map((match) => (
                    <div
                      key={match.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50/80 px-3 py-2"
                    >
                      <div className="min-w-0">
                        <span className="font-bold text-amber-950">
                          Exact Duplicate: {match.patientName}
                        </span>
                        <p className="text-[11px] text-amber-800">
                          {match.date} • {match.hospitalName} ({match.verificationStatus})
                        </p>
                      </div>
                      {onSelectRequest && (
                        <button
                          type="button"
                          onClick={() => onSelectRequest(match.id)}
                          className="rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-amber-900 shadow-2xs hover:bg-amber-100"
                        >
                          Inspect
                        </button>
                      )}
                    </div>
                  ))}

                  {dbMatchForRequest.samePatientOther.map((match) => (
                    <div
                      key={match.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-indigo-200 bg-indigo-50/50 px-3 py-2"
                    >
                      <div className="min-w-0">
                        <span className="font-semibold text-slate-900">
                          Same Patient History: {match.patientName}
                        </span>
                        <p className="text-[11px] text-slate-600">
                          {match.date} • {match.hospitalName} ({match.verificationStatus})
                        </p>
                      </div>
                      {onSelectRequest && (
                        <button
                          type="button"
                          onClick={() => onSelectRequest(match.id)}
                          className="rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-indigo-700 shadow-2xs hover:bg-indigo-100"
                        >
                          Inspect
                        </button>
                      )}
                    </div>
                  ))}

                  {dbMatchForRequest.sameHospitalSameDate.map((match) => (
                    <div
                      key={match.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2"
                    >
                      <div className="min-w-0">
                        <span className="font-semibold text-slate-800">
                          Same Hospital &amp; Date: {match.patientName}
                        </span>
                        <p className="text-[11px] text-slate-500">
                          {match.date} • {match.hospitalName} ({match.verificationStatus})
                        </p>
                      </div>
                      {onSelectRequest && (
                        <button
                          type="button"
                          onClick={() => onSelectRequest(match.id)}
                          className="rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 shadow-2xs hover:bg-slate-100"
                        >
                          Inspect
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 2. Manual Entry vs Database & Form Cross-Check */}
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                    <SearchCheck className="h-4 w-4 text-indigo-600" />
                    <span>Manual Letter Verification &amp; DB Match</span>
                  </h3>
                  <p className="text-xs text-slate-600">
                    Type details from the demand letter to verify against the user&apos;s entry and
                    database records.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleFillFromForm}
                  className="rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-50"
                >
                  Copy from Form
                </button>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase text-slate-600">
                    Patient Name on Letter
                  </label>
                  <input
                    type="text"
                    value={manualPatient}
                    onChange={(e) => setManualPatient(e.target.value)}
                    placeholder={request.patientName}
                    className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-base focus:border-indigo-500 focus:outline-none sm:text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase text-slate-600">
                    Date on Letter
                  </label>
                  <input
                    type="date"
                    value={manualDate}
                    onChange={(e) => setManualDate(e.target.value)}
                    className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-base focus:border-indigo-500 focus:outline-none sm:text-xs"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[11px] font-semibold uppercase text-slate-600">
                    Hospital Name on Letter
                  </label>
                  <input
                    type="text"
                    value={manualHospital}
                    onChange={(e) => setManualHospital(e.target.value)}
                    placeholder={request.hospitalName}
                    className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-base focus:border-indigo-500 focus:outline-none sm:text-xs"
                  />
                </div>
              </div>

              {manualVsForm && (
                <div className="mt-3 space-y-2 rounded-lg border border-slate-200 bg-white p-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                    <span className="font-semibold text-slate-700">
                      Typed Entry vs User Form:
                    </span>
                    <MatchPill
                      matched={manualVsForm.overallStatus === 'Matched'}
                      label={manualVsForm.overallStatus}
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {manualPatient.trim() && (
                      <MatchPill
                        matched={manualVsForm.fields.patientName}
                        label={`Patient: ${manualVsForm.fields.patientName ? 'Matched' : 'Mismatch'}`}
                      />
                    )}
                    {manualDate.trim() && (
                      <MatchPill
                        matched={manualVsForm.fields.date}
                        label={`Date: ${manualVsForm.fields.date ? 'Matched' : 'Mismatch'}`}
                      />
                    )}
                    {manualHospital.trim() && (
                      <MatchPill
                        matched={manualVsForm.fields.hospitalName}
                        label={`Hospital: ${manualVsForm.fields.hospitalName ? 'Matched' : 'Mismatch'}`}
                      />
                    )}
                  </div>
                  {manualVsDatabase && (
                    <p className="pt-1 text-[11px] text-slate-600">
                      <span className="font-semibold">Other DB Matches for Typed Values:</span>{' '}
                      {manualVsDatabase.exactDuplicates.length} exact duplicate(s),{' '}
                      {manualVsDatabase.samePatientOther.length} same-patient record(s).
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Admin Notes & Verification Actions */}
            <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Verification Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Add notes on letter match, doctor signature, or mismatch reason..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-base focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 sm:text-sm"
                />
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleStatusDecision('verified')}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>Confirm &amp; Mark Verified</span>
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleStatusDecision('mismatch_flagged')}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-amber-600 px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-amber-700 disabled:opacity-60"
                >
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>Flag Mismatch</span>
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleStatusDecision('rejected')}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-3 py-2.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60"
                >
                  <XCircle className="h-4 w-4 shrink-0" />
                  <span>Reject</span>
                </button>
              </div>

              {request.verificationStatus === 'verified' && (
                <div className="border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => onToggleCertificate(request)}
                    className={`inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
                      request.certificateIssuedToday
                        ? 'border border-indigo-300 bg-indigo-50 text-indigo-800 hover:bg-indigo-100'
                        : 'bg-indigo-600 text-white hover:bg-indigo-700'
                    }`}
                  >
                    <Award className="h-4 w-4" />
                    <span>
                      {request.certificateIssuedToday
                        ? 'Revoke Today’s Certificate'
                        : 'Issue Certificate Today'}
                    </span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
