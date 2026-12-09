import { useEffect, useState } from 'react';
import {
  addDoc,
  collection,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import {
  AlertTriangle,
  Award,
  Calendar,
  CheckCircle2,
  Droplets,
  ExternalLink,
  FileText,
  Hospital,
  Loader2,
  Upload,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { db } from '../firebase/config';
import { getTodayISTDateString, normalizeText } from '../utils/letterMatcher';
import { openFileInNewTab, prepareFileForFirestore } from '../utils/fileStorageHelper';
import StatusBadge from '../components/StatusBadge';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export default function UserDashboard() {
  const { user, userProfile } = useAuth();

  const [patientName, setPatientName] = useState('');
  const [date, setDate] = useState(getTodayISTDateString() || '');
  const [hospitalName, setHospitalName] = useState('');
  const [bloodGroup, setBloodGroup] = useState('O+');
  const [units, setUnits] = useState(1);
  const [file, setFile] = useState(null);

  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState('');
  const [submitSuccess, setSubmitSuccess] = useState(null);

  const [requests, setRequests] = useState([]);
  const [loadingRequests, setLoadingRequests] = useState(true);

  useEffect(() => {
    if (!db || !user) return undefined;

    const reqQuery = query(
      collection(db, 'blood_requests'),
      where('userId', '==', user.uid)
    );

    const unsubscribe = onSnapshot(
      reqQuery,
      (snapshot) => {
        const items = snapshot.docs.map((docSnap) => ({
          id: docSnap.id,
          ...docSnap.data(),
        }));
        items.sort((a, b) => {
          const tA = a.createdAt?.toMillis?.() ?? 0;
          const tB = b.createdAt?.toMillis?.() ?? 0;
          return tB - tA;
        });
        setRequests(items);
        setLoadingRequests(false);
      },
      (err) => {
        console.error('Error loading user requests:', err);
        setError('Unable to load your submitted requests.');
        setLoadingRequests(false);
      }
    );

    return () => unsubscribe();
  }, [user]);

  function handleFileChange(e) {
    const selected = e.target.files?.[0];
    setError('');
    if (!selected) {
      setFile(null);
      return;
    }

    const isAllowed =
      selected.type.startsWith('image/') ||
      selected.type === 'application/pdf' ||
      selected.name.toLowerCase().endsWith('.pdf');

    if (!isAllowed) {
      setError('Please upload an image (PNG, JPG, WEBP) or PDF demand letter.');
      e.target.value = '';
      setFile(null);
      return;
    }

    if (selected.size > MAX_FILE_SIZE_BYTES) {
      setError('Demand letter file must be 10 MB or smaller.');
      e.target.value = '';
      setFile(null);
      return;
    }

    setFile(selected);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitSuccess(null);

    const trimmedPatient = patientName.trim().replace(/\s+/g, ' ');
    const trimmedHospital = hospitalName.trim().replace(/\s+/g, ' ');
    const patientNameNormalized = normalizeText(trimmedPatient);
    const hospitalNameNormalized = normalizeText(trimmedHospital);

    if (!trimmedPatient || !trimmedHospital || !date) {
      setError('Patient Name, Date, and Hospital Name are required.');
      return;
    }

    if (!file) {
      setError('Please upload a doctor demand letter (image or PDF).');
      return;
    }

    setSubmitting(true);
    setUploadProgress(0);

    try {
      // 1. Check Firestore blood_requests for duplicate (patientNameNormalized + date + hospitalNameNormalized)
      const duplicateQuery = query(
        collection(db, 'blood_requests'),
        where('patientNameNormalized', '==', patientNameNormalized),
        where('date', '==', date),
        where('hospitalNameNormalized', '==', hospitalNameNormalized)
      );
      const duplicateSnap = await getDocs(duplicateQuery);
      const duplicateOfIds = duplicateSnap.docs.map((d) => d.id);
      const isDuplicateFlag = duplicateOfIds.length > 0;

      // 2. Compress & encode demand letter for free Firestore storage (no Blaze Storage plan needed)
      const prepared = await prepareFileForFirestore(file, {
        maxDimension: 1400,
        onProgress: setUploadProgress,
      });
      const letterUrl = prepared.url;
      const resolvedFileType = prepared.fileType;

      // 3. Save request document in Firestore
      const docRef = await addDoc(collection(db, 'blood_requests'), {
        userId: user.uid,
        requesterEmail: userProfile?.email || user.email || '',
        requesterName: userProfile?.name || '',
        patientName: trimmedPatient,
        patientNameNormalized,
        date,
        hospitalName: trimmedHospital,
        hospitalNameNormalized,
        bloodGroup,
        units: Number(units) || 1,
        letterUrl,
        fileName: prepared.fileName,
        fileType: resolvedFileType,
        isDuplicateFlag,
        duplicateOfIds,
        verificationStatus: 'pending_review',
        adminNotes: '',
        certificateIssuedToday: false,
        certificateIssuedAt: null,
        createdAt: serverTimestamp(),
      });

      setSubmitSuccess({
        id: docRef.id,
        isDuplicateFlag,
        duplicateCount: duplicateOfIds.length,
      });

      setPatientName('');
      setHospitalName('');
      setUnits(1);
      setFile(null);
      setUploadProgress(0);
      const fileInput = document.getElementById('demand-letter-input');
      if (fileInput) fileInput.value = '';
    } catch (err) {
      console.error('Submission failed:', err);
      setError(err.message || 'Failed to submit blood demand request.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="mb-6 flex flex-col justify-between gap-3 sm:mb-8 sm:flex-row sm:items-center">
        <div className="min-w-0">
          <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
            Blood Demand Dashboard
          </h1>
          <p className="mt-1 break-words text-sm text-slate-600">
            Welcome,{' '}
            <span className="font-semibold text-slate-800">
              {userProfile?.name || user?.email}
            </span>
            . Submit a demand request with a doctor&apos;s letter and track verification status.
          </p>
        </div>
        <div className="self-start rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-600 shadow-xs sm:self-auto">
          Total Requests Submitted:{' '}
          <span className="font-bold text-slate-900">{requests.length}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
        {/* Submission Form */}
        <section className="min-w-0 lg:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <Droplets className="h-5 w-5 text-rose-600" />
              New Blood Demand Request
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              All submissions are checked for duplicates and verified against the uploaded demand letter.
            </p>

            {error && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <span>{error}</span>
              </div>
            )}

            {submitSuccess && (
              <div
                className={`mt-4 flex items-start gap-2 rounded-xl border p-3.5 text-sm ${
                  submitSuccess.isDuplicateFlag
                    ? 'border-amber-300 bg-amber-50 text-amber-900'
                    : 'border-emerald-200 bg-emerald-50 text-emerald-900'
                }`}
              >
                {submitSuccess.isDuplicateFlag ? (
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                ) : (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                )}
                <div>
                  <p className="font-semibold">
                    {submitSuccess.isDuplicateFlag
                      ? 'Submitted with Duplicate Alert Flag'
                      : 'Request Submitted Successfully'}
                  </p>
                  <p className="mt-0.5 text-xs">
                    {submitSuccess.isDuplicateFlag
                      ? `An existing request matched this Patient Name, Date, and Hospital (${submitSuccess.duplicateCount} matching record${submitSuccess.duplicateCount > 1 ? 's' : ''}). Admins have been alerted to review.`
                      : 'Your request is queued for admin document verification.'}
                  </p>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="md:col-span-2">
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Patient Name *
                </label>
                <input
                  type="text"
                  required
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  placeholder="e.g. Aarav Sharma"
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Date of Demand *
                </label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                    Blood Group
                  </label>
                  <select
                    value={bloodGroup}
                    onChange={(e) => setBloodGroup(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2.5 text-base focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                  >
                    {BLOOD_GROUPS.map((bg) => (
                      <option key={bg} value={bg}>
                        {bg}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                    Units
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    required
                    value={units}
                    onChange={(e) => setUnits(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                  />
                </div>
              </div>

              <div className="md:col-span-2">
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Hospital Name *
                </label>
                <input
                  type="text"
                  required
                  value={hospitalName}
                  onChange={(e) => setHospitalName(e.target.value)}
                  placeholder="e.g. City General Hospital"
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                />
              </div>

              <div className="md:col-span-2">
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Doctor Demand Letter (Image or PDF) *
                </label>
                <label
                  htmlFor="demand-letter-input"
                  className="flex min-h-[110px] cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/70 px-4 py-5 text-center transition hover:border-rose-400 hover:bg-rose-50/40"
                >
                  <Upload className="h-6 w-6 shrink-0 text-slate-400" />
                  <span className="mt-2 w-full break-all text-xs font-semibold text-slate-700">
                    {file ? file.name : 'Click to choose an image or PDF'}
                  </span>
                  <span className="mt-0.5 text-[11px] text-slate-500">
                    PNG, JPG, WEBP (auto-compressed) or PDF (up to 580 KB)
                  </span>
                  <input
                    id="demand-letter-input"
                    type="file"
                    accept="image/*,.pdf,application/pdf"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
              </div>

              {submitting && uploadProgress > 0 && (
                <div className="md:col-span-2">
                  <div className="mb-1 flex justify-between text-xs font-medium text-slate-600">
                    <span>Processing demand letter...</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full bg-rose-600 transition-all duration-200"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-60 md:col-span-2"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{submitting ? 'Submitting Request...' : 'Submit Blood Demand Request'}</span>
              </button>
            </form>
          </div>
        </section>

        {/* User's Submitted Requests */}
        <section className="min-w-0 lg:col-span-7">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="text-lg font-bold text-slate-900">Your Submitted Requests</h2>
            <p className="mt-1 text-xs text-slate-500">
              Live status updates as admins review your doctor demand letter.
            </p>

            {loadingRequests ? (
              <div className="flex items-center justify-center py-16 text-slate-500">
                <Loader2 className="mr-2 h-5 w-5 animate-spin text-rose-600" />
                <span className="text-sm">Loading requests...</span>
              </div>
            ) : requests.length === 0 ? (
              <div className="mt-6 rounded-xl border border-dashed border-slate-200 py-14 text-center">
                <FileText className="mx-auto h-8 w-8 text-slate-300" />
                <p className="mt-2 text-sm font-medium text-slate-700">No requests submitted yet</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Use the form on the left to submit your first blood demand request.
                </p>
              </div>
            ) : (
              <div className="mt-5 space-y-4">
                {requests.map((req) => (
                  <div
                    key={req.id}
                    className={`rounded-xl border p-4 transition ${
                      req.isDuplicateFlag
                        ? 'border-amber-300 bg-amber-50/40'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-bold text-slate-900">{req.patientName}</h3>
                          <span className="rounded-md bg-rose-100 px-2 py-0.5 text-xs font-bold text-rose-800">
                            {req.bloodGroup} • {req.units} {req.units === 1 ? 'Unit' : 'Units'}
                          </span>
                          {req.isDuplicateFlag && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                              <AlertTriangle className="h-3 w-3" />
                              Duplicate Flagged
                            </span>
                          )}
                        </div>
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                          <span className="inline-flex items-center gap-1">
                            <Hospital className="h-3.5 w-3.5 text-slate-400" />
                            {req.hospitalName}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5 text-slate-400" />
                            {req.date}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-1.5">
                        <StatusBadge status={req.verificationStatus} />
                        {req.certificateIssuedToday && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                            <Award className="h-3 w-3" />
                            Certificate Issued
                          </span>
                        )}
                      </div>
                    </div>

                    {req.adminNotes && (
                      <div className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700">
                        <span className="font-semibold">Admin Note:</span> {req.adminNotes}
                      </div>
                    )}

                    <div className="mt-3 flex flex-col gap-2 border-t border-slate-100 pt-2.5 text-xs sm:flex-row sm:items-center sm:justify-between">
                      <span className="break-all font-mono text-[11px] text-slate-400">
                        ID: {req.id}
                      </span>
                      {req.letterUrl && (
                        <button
                          type="button"
                          onClick={() => openFileInNewTab(req.letterUrl)}
                          className="inline-flex min-h-[36px] items-center gap-1 self-start font-semibold text-rose-600 hover:underline sm:self-auto"
                        >
                          <span className="break-all text-left">
                            View Demand Letter ({req.fileName || 'Document'})
                          </span>
                          <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
