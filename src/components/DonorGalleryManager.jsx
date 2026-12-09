import { useEffect, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
} from 'firebase/firestore';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ImagePlus,
  Loader2,
  Trash2,
  Upload,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { db } from '../firebase/config';
import { getTodayISTDateString } from '../utils/letterMatcher';
import { prepareFileForFirestore } from '../utils/fileStorageHelper';

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

export default function DonorGalleryManager() {
  const { user } = useAuth();
  const [donorName, setDonorName] = useState('');
  const [caption, setCaption] = useState('');
  const [campDate, setCampDate] = useState(getTodayISTDateString() || '');
  const [file, setFile] = useState(null);

  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [photos, setPhotos] = useState([]);
  const [loadingPhotos, setLoadingPhotos] = useState(true);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    if (!db) return undefined;

    const unsubscribe = onSnapshot(
      collection(db, 'donor_gallery'),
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
        setPhotos(docs);
        setLoadingPhotos(false);
      },
      (err) => {
        console.error('Error loading donor gallery:', err);
        setError('Unable to load donor gallery items.');
        setLoadingPhotos(false);
      }
    );

    return () => unsubscribe();
  }, []);

  function handleFileSelect(e) {
    setError('');
    const selected = e.target.files?.[0];
    if (!selected) {
      setFile(null);
      return;
    }

    if (!selected.type.startsWith('image/')) {
      setError('Please select a valid image file (PNG, JPG, WEBP).');
      e.target.value = '';
      setFile(null);
      return;
    }

    if (selected.size > MAX_IMAGE_BYTES) {
      setError('Image must be 10 MB or smaller.');
      e.target.value = '';
      setFile(null);
      return;
    }

    setFile(selected);
  }

  async function handleUpload(e) {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!caption.trim()) {
      setError('Camp / Event Title is required.');
      return;
    }
    if (!file) {
      setError('Please choose a donor or camp photo to upload.');
      return;
    }

    setUploading(true);
    setProgress(0);

    try {
      const prepared = await prepareFileForFirestore(file, {
        maxDimension: 1200,
        onProgress: setProgress,
      });

      await addDoc(collection(db, 'donor_gallery'), {
        imageUrl: prepared.url,
        donorName: donorName.trim(),
        caption: caption.trim(),
        campDate: campDate || '',
        uploadedBy: user?.uid || null,
        createdAt: serverTimestamp(),
      });

      setDonorName('');
      setCaption('');
      setFile(null);
      setProgress(0);
      setSuccessMsg('Photo added to the public "Our Blood Heroes" gallery!');
      const input = document.getElementById('donor-gallery-file-input');
      if (input) input.value = '';
    } catch (err) {
      console.error('Failed to upload donor photo:', err);
      setError(err.message || 'Failed to upload donor photo.');
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(item) {
    if (!window.confirm('Remove this photo from the public Donor Gallery?')) return;
    setDeletingId(item.id);
    setError('');

    try {
      await deleteDoc(doc(db, 'donor_gallery', item.id));
    } catch (err) {
      console.error('Failed to delete donor photo:', err);
      setError(err.message || 'Failed to delete gallery photo.');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
      {/* Upload Form */}
      <section className="min-w-0 lg:col-span-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <ImagePlus className="h-5 w-5 text-rose-600" />
            Upload to Donor Gallery
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Photos uploaded here appear immediately in the &quot;Our Blood Heroes&quot; section on
            the public Home Page.
          </p>

          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleUpload} className="mt-5 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Donor Name (Optional)
              </label>
              <input
                type="text"
                value={donorName}
                onChange={(e) => setDonorName(e.target.value)}
                placeholder="e.g. Rohan Mehta / NSS Volunteers"
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-500/20"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Camp / Event Title *
              </label>
              <input
                type="text"
                required
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="e.g. ITM Annual Blood Donation Camp #6"
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-500/20"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Date
              </label>
              <input
                type="date"
                value={campDate}
                onChange={(e) => setCampDate(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-500/20"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Photo (Image) *
              </label>
              <label
                htmlFor="donor-gallery-file-input"
                className="flex min-h-[110px] cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-center transition hover:border-rose-400 hover:bg-rose-50/40"
              >
                <Upload className="h-6 w-6 shrink-0 text-slate-400" />
                <span className="mt-2 w-full break-all text-xs font-semibold text-slate-700">
                  {file ? file.name : 'Choose donor or camp photo (PNG, JPG, WEBP)'}
                </span>
                <input
                  id="donor-gallery-file-input"
                  type="file"
                  accept="image/*"
                  onChange={handleFileSelect}
                  className="hidden"
                />
              </label>
            </div>

            {uploading && progress > 0 && (
              <div>
                <div className="mb-1 flex justify-between text-xs text-slate-600">
                  <span>Uploading photo...</span>
                  <span>{progress}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full bg-rose-600 transition-all"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={uploading}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:opacity-60"
            >
              {uploading && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{uploading ? 'Uploading...' : 'Publish to Donor Wall'}</span>
            </button>
          </form>
        </div>
      </section>

      {/* Gallery Grid */}
      <section className="min-w-0 lg:col-span-7">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">
              Published Gallery Photos ({photos.length})
            </h2>
          </div>

          {loadingPhotos ? (
            <div className="flex items-center justify-center py-14 text-slate-500">
              <Loader2 className="mr-2 h-5 w-5 animate-spin text-rose-600" />
              <span className="text-sm">Loading gallery...</span>
            </div>
          ) : photos.length === 0 ? (
            <div className="mt-6 rounded-xl border border-dashed border-slate-200 py-14 text-center text-sm text-slate-500">
              No donor photos published yet.
            </div>
          ) : (
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {photos.map((item) => (
                <div
                  key={item.id}
                  className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50/40"
                >
                  <div className="aspect-[4/3] bg-slate-100">
                    <img
                      src={item.imageUrl}
                      alt={item.donorName || item.caption}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 p-3.5">
                    {item.donorName && (
                      <h3 className="break-words text-sm font-bold text-slate-900">
                        {item.donorName}
                      </h3>
                    )}
                    <p className="break-words text-xs font-medium text-slate-700">
                      {item.caption}
                    </p>
                    <div className="mt-2.5 flex items-center justify-between border-t border-slate-200/70 pt-2">
                      <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                        <Calendar className="h-3 w-3 shrink-0" />
                        {item.campDate || 'No date'}
                      </span>
                      <button
                        type="button"
                        disabled={deletingId === item.id}
                        onClick={() => handleDelete(item)}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5 shrink-0" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
