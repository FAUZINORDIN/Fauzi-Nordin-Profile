import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { InsightItem, MY_INSIGHT } from '../data/siteData';
import {
  ADMIN_EMAIL,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';

export const REFLECTION_LIMITS = {
  labelMax: 60,
  dateMax: 60,
  timeMax: 40,
  greetingMax: 800,
  quoteMax: 400,
} as const;

interface ReflectionContextValue {
  reflection: InsightItem;
  loadingReflection: boolean;
  authReady: boolean;
  user: User | null;
  isAdmin: boolean;
  signInAsAdmin: () => Promise<void>;
  signOutAdmin: () => Promise<void>;
  saveReflection: (draft: InsightItem) => Promise<void>;
  refreshReflection: () => Promise<void>;
}

const ReflectionContext = createContext<ReflectionContextValue | null>(null);

const REFLECTION_COLLECTION = 'reflections';
const REFLECTION_DOC_ID = 'current';
const REFLECTION_PATH = `${REFLECTION_COLLECTION}/${REFLECTION_DOC_ID}`;

function normalizeField(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function ReflectionProvider({ children }: { children: ReactNode }) {
  const [reflection, setReflection] = useState<InsightItem>(MY_INSIGHT);
  const [loadingReflection, setLoadingReflection] = useState(true);
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [docExists, setDocExists] = useState(false);

  const checkAdminAccess = useCallback(async (currentUser: User | null): Promise<boolean> => {
    if (!currentUser || !currentUser.emailVerified) {
      return false;
    }
    if (currentUser.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
      return true;
    }
    try {
      const adminSnap = await getDoc(doc(db, 'admins', currentUser.uid));
      return adminSnap.exists();
    } catch {
      return false;
    }
  }, []);

  const refreshReflection = useCallback(async () => {
    try {
      const snap = await getDoc(doc(db, REFLECTION_COLLECTION, REFLECTION_DOC_ID));
      if (snap.exists()) {
        const data = snap.data();
        setDocExists(true);
        setReflection({
          label: typeof data.label === 'string' && data.label.trim() ? data.label : MY_INSIGHT.label,
          date: typeof data.date === 'string' && data.date.trim() ? data.date : MY_INSIGHT.date,
          time: typeof data.time === 'string' && data.time.trim() ? data.time : MY_INSIGHT.time,
          greeting:
            typeof data.greeting === 'string' && data.greeting.trim()
              ? data.greeting
              : MY_INSIGHT.greeting,
          quote:
            typeof data.quote === 'string' && data.quote.trim() ? data.quote : MY_INSIGHT.quote,
        });
      } else {
        setDocExists(false);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (
        message.includes('the client is offline') ||
        message.toLowerCase().includes('unavailable')
      ) {
        // Keep the bundled MY_INSIGHT default displayed while offline.
        setDocExists(false);
      } else {
        console.warn('Unable to load latest reflection from Firestore:', message);
      }
    } finally {
      setLoadingReflection(false);
    }
  }, []);

  useEffect(() => {
    void refreshReflection();
  }, [refreshReflection]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      const allowed = await checkAdminAccess(nextUser);
      setIsAdmin(allowed);
      setAuthReady(true);
    });
    return unsubscribe;
  }, [checkAdminAccess]);

  const signInAsAdmin = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
  }, []);

  const signOutAdmin = useCallback(async () => {
    await signOut(auth);
  }, []);

  const saveReflection = useCallback(
    async (draft: InsightItem) => {
      const currentUser = auth.currentUser;
      if (!currentUser || !isAdmin) {
        throw new Error('Akses terhad kepada pentadbir yang disahkan sahaja.');
      }

      const payload = {
        label: normalizeField(draft.label, REFLECTION_LIMITS.labelMax),
        date: normalizeField(draft.date, REFLECTION_LIMITS.dateMax),
        time: normalizeField(draft.time, REFLECTION_LIMITS.timeMax),
        greeting: normalizeField(draft.greeting, REFLECTION_LIMITS.greetingMax),
        quote: normalizeField(draft.quote, REFLECTION_LIMITS.quoteMax),
        updatedBy: currentUser.uid,
        updatedAt: serverTimestamp(),
      };

      if (
        !payload.label ||
        !payload.date ||
        !payload.time ||
        !payload.greeting ||
        !payload.quote
      ) {
        throw new Error('Sila lengkapkan semua ruangan sebelum menyimpan.');
      }

      const docRef = doc(db, REFLECTION_COLLECTION, REFLECTION_DOC_ID);
      try {
        await setDoc(docRef, payload);
        setDocExists(true);
      } catch (error) {
        handleFirestoreError(
          error,
          docExists ? OperationType.UPDATE : OperationType.CREATE,
          REFLECTION_PATH
        );
      }

      setReflection({
        label: payload.label,
        date: payload.date,
        time: payload.time,
        greeting: payload.greeting,
        quote: payload.quote,
      });
    },
    [docExists, isAdmin]
  );

  return (
    <ReflectionContext.Provider
      value={{
        reflection,
        loadingReflection,
        authReady,
        user,
        isAdmin,
        signInAsAdmin,
        signOutAdmin,
        saveReflection,
        refreshReflection,
      }}
    >
      {children}
    </ReflectionContext.Provider>
  );
}

export function useReflection() {
  const context = useContext(ReflectionContext);
  if (!context) {
    throw new Error('useReflection must be used within a ReflectionProvider');
  }
  return context;
}
