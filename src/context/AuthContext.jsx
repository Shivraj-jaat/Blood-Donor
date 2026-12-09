import { createContext, useContext, useEffect, useState } from 'react';
import {
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { doc, getDoc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  auth,
  authPersistenceReady,
  db,
  isFirebaseConfigured,
  SUPER_ADMIN_EMAIL,
} from '../firebase/config';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [approvalStatus, setApprovalStatus] = useState(null);
  const [loading, setLoading] = useState(true);

  function clearAuthState() {
    setUser(null);
    setUserProfile(null);
    setUserRole(null);
    setApprovalStatus(null);
  }

  function applyProfileState(profile) {
    setUserProfile(profile);
    setUserRole(profile?.role || null);
    setApprovalStatus(profile?.approvalStatus || null);
  }

  useEffect(() => {
    if (!isFirebaseConfigured || !auth || !db) {
      clearAuthState();
      setLoading(false);
      return undefined;
    }

    let isMounted = true;
    let unsubscribeAuth = null;
    let unsubscribeProfile = null;

    authPersistenceReady.finally(() => {
      if (!isMounted) return;

      unsubscribeAuth = onAuthStateChanged(auth, (firebaseUser) => {
        if (unsubscribeProfile) {
          unsubscribeProfile();
          unsubscribeProfile = null;
        }

        if (!firebaseUser) {
          clearAuthState();
          setLoading(false);
          return;
        }

        setLoading(true);
        setUser(firebaseUser);

        const profileRef = doc(db, 'users', firebaseUser.uid);
        unsubscribeProfile = onSnapshot(
          profileRef,
          (profileSnap) => {
            if (profileSnap.exists()) {
              applyProfileState({ uid: firebaseUser.uid, ...profileSnap.data() });
            } else {
              applyProfileState(null);
            }
            setLoading(false);
          },
          (err) => {
            console.error('Failed to listen to user profile:', err);
            applyProfileState(null);
            setLoading(false);
          }
        );
      });
    });

    return () => {
      isMounted = false;
      if (unsubscribeAuth) unsubscribeAuth();
      if (unsubscribeProfile) unsubscribeProfile();
    };
  }, []);

  async function signupWithRole({ name, email, password, role }) {
    if (!auth || !db) {
      throw new Error('Firebase is not configured. Check your .env file.');
    }

    await setPersistence(auth, browserSessionPersistence);

    const normalizedEmail = email.trim().toLowerCase();
    const credential = await createUserWithEmailAndPassword(auth, normalizedEmail, password);
    const uid = credential.user.uid;

    const isDesignatedSuperAdmin =
      (role === 'admin' || role === 'super_admin') &&
      Boolean(SUPER_ADMIN_EMAIL) &&
      normalizedEmail === SUPER_ADMIN_EMAIL;

    const resolvedRole = isDesignatedSuperAdmin ? 'super_admin' : role;
    const resolvedApprovalStatus =
      resolvedRole === 'user' || resolvedRole === 'super_admin' ? 'approved' : 'pending';

    const profileData = {
      name: name.trim(),
      email: normalizedEmail,
      role: resolvedRole,
      approvalStatus: resolvedApprovalStatus,
      approvedBy: null,
      createdAt: serverTimestamp(),
    };

    await setDoc(doc(db, 'users', uid), profileData);
    const localProfile = { uid, ...profileData };
    setUser(credential.user);
    applyProfileState(localProfile);
    return { user: credential.user, profile: localProfile };
  }

  async function loginWithRole({ email, password, expectedPortal }) {
    if (!auth || !db) {
      throw new Error('Firebase is not configured. Check your .env file.');
    }

    await setPersistence(auth, browserSessionPersistence);

    const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
    const uid = credential.user.uid;
    const profileSnap = await getDoc(doc(db, 'users', uid));

    if (!profileSnap.exists()) {
      await signOut(auth);
      clearAuthState();
      throw new Error('User profile not found in Firestore. Please sign up first.');
    }

    const profile = { uid, ...profileSnap.data() };

    if (expectedPortal === 'user' && profile.role !== 'user') {
      await signOut(auth);
      clearAuthState();
      throw new Error(
        'This account is registered for Admin / Super Admin access. Please use the Admin Portal login.'
      );
    }

    if (
      expectedPortal === 'admin' &&
      profile.role !== 'admin' &&
      profile.role !== 'super_admin'
    ) {
      await signOut(auth);
      clearAuthState();
      throw new Error(
        'Access denied: This account is registered as a Standard User. Please use the User Login page.'
      );
    }

    if (expectedPortal === 'super_admin' && profile.role !== 'super_admin') {
      await signOut(auth);
      clearAuthState();
      throw new Error('Access denied: Only Super Admin accounts can sign in here.');
    }

    setUser(credential.user);
    applyProfileState(profile);
    return { user: credential.user, profile };
  }

  async function refreshProfile() {
    if (!db || !user) return null;
    const profileSnap = await getDoc(doc(db, 'users', user.uid));
    if (profileSnap.exists()) {
      const updated = { uid: user.uid, ...profileSnap.data() };
      applyProfileState(updated);
      return updated;
    }
    return null;
  }

  async function logout() {
    if (!auth) return;
    await signOut(auth);
    clearAuthState();
  }

  const value = {
    user,
    currentUser: user,
    userProfile,
    userRole,
    approvalStatus,
    loading,
    signupWithRole,
    loginWithRole,
    refreshProfile,
    logout,
    isFirebaseConfigured,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
