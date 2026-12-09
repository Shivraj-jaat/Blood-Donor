import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  browserSessionPersistence,
  getAuth,
  initializeAuth,
  setPersistence,
} from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
  firebaseConfig.authDomain &&
  firebaseConfig.projectId &&
  firebaseConfig.appId &&
  !firebaseConfig.apiKey.startsWith('your_')
);

export const SUPER_ADMIN_EMAIL = (
  import.meta.env.VITE_SUPER_ADMIN_EMAIL || ''
)
  .trim()
  .toLowerCase();

let app = null;
let authInstance = null;

if (isFirebaseConfigured) {
  const existingApps = getApps();
  app = existingApps.length > 0 ? getApp() : initializeApp(firebaseConfig);

  if (existingApps.length === 0) {
    // Enforce session-only persistence from startup so closed tabs/browsers never auto-restore local sessions
    authInstance = initializeAuth(app, {
      persistence: browserSessionPersistence,
    });
  } else {
    authInstance = getAuth(app);
  }
}

export const auth = authInstance;
export const authPersistenceReady = auth
  ? setPersistence(auth, browserSessionPersistence).catch((err) => {
      console.error('Failed to enforce browserSessionPersistence:', err);
    })
  : Promise.resolve();

export const db = app ? getFirestore(app) : null;
export const storage =
  app && firebaseConfig.storageBucket ? getStorage(app) : null;

export default app;
