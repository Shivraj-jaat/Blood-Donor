import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { collection, onSnapshot } from 'firebase/firestore';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  Droplets,
  FileUp,
  HeartHandshake,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { db } from '../firebase/config';
import { ITM_NSS_CONFIG } from '../constants/nssConfig';
import { getHomePathForProfile } from '../components/ProtectedRoute';

export default function Home() {
  const { user, userProfile, isFirebaseConfigured } = useAuth();
  const location = useLocation();
  const [galleryItems, setGalleryItems] = useState([]);
  const [loadingGallery, setLoadingGallery] = useState(true);

  useEffect(() => {
    if (location.hash) {
      const target = document.getElementById(location.hash.slice(1));
      if (target) {
        setTimeout(() => target.scrollIntoView({ behavior: 'smooth' }), 80);
      }
    }
  }, [location.hash]);

  useEffect(() => {
    if (!isFirebaseConfigured || !db) {
      setLoadingGallery(false);
      return undefined;
    }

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
        setGalleryItems(docs);
        setLoadingGallery(false);
      },
      (err) => {
        console.error('Failed to load donor gallery:', err);
        setLoadingGallery(false);
      }
    );

    return () => unsubscribe();
  }, [isFirebaseConfigured]);

  const { helpline, impactStats } = ITM_NSS_CONFIG;
  const cleanPhoneHref = helpline.primaryPhone.replace(/[^+\d]/g, '');

  return (
    <div className="bg-slate-50">
      {/* Firebase Config Notice */}
      {!isFirebaseConfigured && (
        <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
          <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <div className="min-w-0">
              <p className="font-semibold">Firebase configuration required</p>
              <p className="mt-0.5 break-words text-amber-800">
                Add your Firebase Web App credentials to{' '}
                <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">.env</code>{' '}
                and restart{' '}
                <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">
                  npm.cmd run dev
                </code>
                .
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 1. Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-b from-rose-50/90 via-white to-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <div className="mx-auto max-w-3xl text-center">
            <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-rose-200 bg-white px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-rose-700 shadow-2xs sm:text-xs">
              <Droplets className="h-3.5 w-3.5 shrink-0 text-rose-600" />
              <span className="truncate">ITM NSS Unit — Youth for Life &amp; Humanity</span>
            </div>

            <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
              Verified Blood Demand &amp; Emergency Support Portal
            </h1>

            <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-slate-600 sm:mt-5 sm:text-base lg:text-lg">
              Led by the <strong className="text-slate-900">ITM NSS Unit</strong>, our portal
              connects patients in urgent need with verified blood support, screens every request
              against official doctor demand letters, and celebrates our campus blood heroes.
            </p>

            <div className="mt-7 flex flex-col items-stretch justify-center gap-3 sm:mt-8 sm:flex-row sm:flex-wrap sm:items-center">
              {user && userProfile ? (
                <Link
                  to={getHomePathForProfile(userProfile)}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-700 sm:w-auto"
                >
                  {userProfile.role === 'user' ? (
                    <>
                      <FileUp className="h-4 w-4 shrink-0" />
                      <span>Upload Demand Letter</span>
                    </>
                  ) : (
                    <>
                      <span>Go to Your Dashboard</span>
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </Link>
              ) : (
                <>
                  <Link
                    to="/user/login"
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-700 sm:w-auto"
                  >
                    <Droplets className="h-4 w-4 shrink-0" />
                    <span>Request Blood (User Login)</span>
                  </Link>
                  <Link
                    to="/user/signup"
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-white px-5 py-3 text-sm font-semibold text-rose-700 transition hover:bg-rose-50 sm:w-auto"
                  >
                    <span>New User Sign Up</span>
                  </Link>
                </>
              )}
              <Link
                to="/admin/login"
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 sm:w-auto"
              >
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>Admin Login</span>
              </Link>
            </div>
          </div>

          {/* 2. Impact & Milestone Counters */}
          <div className="mt-12 grid grid-cols-1 gap-4 sm:mt-14 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
            {impactStats.map((stat, idx) => (
              <div
                key={stat.label}
                className={`rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm transition hover:border-rose-200 ${
                  idx === 2 ? 'sm:col-span-2 lg:col-span-1' : ''
                }`}
              >
                <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                  {idx === 0 ? (
                    <HeartHandshake className="h-6 w-6" />
                  ) : idx === 1 ? (
                    <Users className="h-6 w-6" />
                  ) : (
                    <ShieldCheck className="h-6 w-6" />
                  )}
                </div>
                <p className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                  {stat.value}
                </p>
                <h2 className="mt-1 text-sm font-bold text-slate-800">{stat.label}</h2>
                <p className="mt-1 text-xs text-slate-500">{stat.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Donor Wall / Gallery Section ("Our Blood Heroes") */}
      <section id="donor-wall" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-100 px-3 py-1 text-xs font-bold text-rose-700">
              <Sparkles className="h-3.5 w-3.5" />
              Community Appreciation
            </span>
            <h2 className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              Our Blood Heroes
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Moments and donors from ITM NSS Unit blood donation camps and emergency drives.
            </p>
          </div>
        </div>

        {loadingGallery ? (
          <div className="flex items-center justify-center py-16 text-slate-500">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-rose-600" />
            <span className="text-sm">Loading Our Blood Heroes gallery...</span>
          </div>
        ) : galleryItems.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
            <HeartHandshake className="mx-auto h-10 w-10 text-rose-300" />
            <h3 className="mt-3 text-base font-bold text-slate-800">
              Donor Gallery Coming Soon
            </h3>
            <p className="mx-auto mt-1 max-w-md text-xs text-slate-500">
              Approved ITM NSS Admins can upload blood camp and donor photos from the Admin
              Dashboard&apos;s Manage Donor Gallery tab to feature heroes here.
            </p>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {galleryItems.map((item) => (
              <article
                key={item.id}
                className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
                  <img
                    src={item.imageUrl}
                    alt={item.donorName || item.caption || 'ITM NSS Blood Hero'}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    loading="lazy"
                  />
                  <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-rose-600/95 px-2.5 py-1 text-[11px] font-bold text-white shadow-sm">
                    <HeartHandshake className="h-3 w-3" />
                    Thank You, Hero!
                  </span>
                </div>
                <div className="min-w-0 p-4">
                  {item.donorName && (
                    <h3 className="break-words text-base font-bold text-slate-900">
                      {item.donorName}
                    </h3>
                  )}
                  <p className="mt-0.5 break-words text-sm font-medium text-slate-700">
                    {item.caption || 'ITM NSS Blood Donation Drive'}
                  </p>
                  {item.campDate && (
                    <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-slate-500">
                      <Calendar className="h-3.5 w-3.5 shrink-0 text-rose-500" />
                      <span>{item.campDate}</span>
                    </p>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* 4. Contact & Helpline Section */}
      <section id="contact-nss" className="border-t border-slate-200 bg-white py-12 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="overflow-hidden rounded-3xl border border-rose-200 bg-gradient-to-br from-rose-600 to-rose-700 p-6 text-white shadow-lg sm:p-10">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
              <div className="min-w-0 lg:col-span-7">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-rose-100">
                  <Phone className="h-3.5 w-3.5" />
                  Urgent Assistance &amp; Helpline
                </span>
                <h2 className="mt-3 text-2xl font-extrabold sm:text-3xl">
                  Need Urgent Blood Support? Reach Out to ITM NSS Unit
                </h2>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-rose-100">
                  If you face an emergency blood requirement, need help verifying a demand letter, or
                  want to volunteer for upcoming ITM NSS blood donation camps, contact our student
                  coordinators directly.
                </p>

                <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                  <a
                    href={`tel:${cleanPhoneHref}`}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-rose-700 shadow-sm transition hover:bg-rose-50 sm:w-auto"
                  >
                    <Phone className="h-4 w-4 shrink-0" />
                    <span>Call {helpline.primaryPhone}</span>
                  </a>
                  <a
                    href={`https://wa.me/${helpline.whatsappNumber}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-white/30 bg-rose-800/60 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-rose-800 sm:w-auto"
                  >
                    <MessageCircle className="h-4 w-4 shrink-0" />
                    <span>WhatsApp NSS Desk</span>
                  </a>
                </div>
              </div>

              <div className="min-w-0 rounded-2xl bg-white/10 p-5 backdrop-blur-xs lg:col-span-5">
                <h3 className="text-sm font-bold uppercase tracking-wider text-rose-100">
                  ITM NSS Unit Contact Desk
                </h3>
                <ul className="mt-4 space-y-3 text-sm">
                  <li className="flex items-start gap-2.5">
                    <Phone className="mt-0.5 h-4 w-4 shrink-0 text-rose-200" />
                    <div className="min-w-0">
                      <span className="block font-semibold">Helpline Numbers</span>
                      <span className="break-words text-rose-100">
                        {helpline.primaryPhone} • {helpline.secondaryPhone}
                      </span>
                    </div>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Mail className="mt-0.5 h-4 w-4 shrink-0 text-rose-200" />
                    <div className="min-w-0">
                      <span className="block font-semibold">Official Email</span>
                      <span className="break-all text-rose-100">{helpline.email}</span>
                    </div>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-rose-200" />
                    <div className="min-w-0">
                      <span className="block font-semibold">Campus Desk</span>
                      <span className="break-words text-rose-100">{helpline.campusDesk}</span>
                      <span className="block break-words text-xs text-rose-200">
                        {helpline.timings}
                      </span>
                    </div>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
