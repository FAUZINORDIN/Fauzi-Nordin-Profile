import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { InsightItem, MY_INSIGHT } from '../data/siteData';
import {
  ADMIN_EMAIL,
  auth,
  db,
  FIRESTORE_DB_PATH,
  FIRESTORE_REST_URL,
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

function isOfflineError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code ?? '').toLowerCase()
      : '';
  return (
    code === 'unavailable' ||
    msg.includes('the client is offline') ||
    msg.includes('could not reach cloud firestore') ||
    msg.includes('unavailable') ||
    msg.includes('deadline-exceeded')
  );
}

function parseReflectionFields(data: Record<string, unknown>): InsightItem {
  return {
    label: typeof data.label === 'string' && data.label.trim() ? data.label : MY_INSIGHT.label,
    date: typeof data.date === 'string' && data.date.trim() ? data.date : MY_INSIGHT.date,
    time: typeof data.time === 'string' && data.time.trim() ? data.time : MY_INSIGHT.time,
    greeting:
      typeof data.greeting === 'string' && data.greeting.trim() ? data.greeting : MY_INSIGHT.greeting,
    quote: typeof data.quote === 'string' && data.quote.trim() ? data.quote : MY_INSIGHT.quote,
  };
}

async function fetchReflectionViaRest(): Promise<InsightItem | null> {
  const res = await fetch(`${FIRESTORE_REST_URL}/documents/${REFLECTION_PATH}`);
  if (res.status === 404) {
    return null;
  }
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const json = (await res.json()) as {
    fields?: Record<string, { stringValue?: string }>;
  };
  if (!json.fields) {
    return null;
  }
  return parseReflectionFields({
    label: json.fields.label?.stringValue,
    date: json.fields.date?.stringValue,
    time: json.fields.time?.stringValue,
    greeting: json.fields.greeting?.stringValue,
    quote: json.fields.quote?.stringValue,
  });
}

async function saveReflectionViaRest(
  currentUser: User,
  payload: Omit<InsightItem, never> & { updatedBy: string }
): Promise<void> {
  const idToken = await currentUser.getIdToken();
  const docName = `${FIRESTORE_DB_PATH}/documents/${REFLECTION_PATH}`;
  const res = await fetch(`${FIRESTORE_REST_URL}/documents:commit`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({
      writes: [
        {
          update: {
            name: docName,
            fields: {
              label: { stringValue: payload.label },
              date: { stringValue: payload.date },
              time: { stringValue: payload.time },
              greeting: { stringValue: payload.greeting },
              quote: { stringValue: payload.quote },
              updatedBy: { stringValue: payload.updatedBy },
            },
          },
          updateTransforms: [
            {
              fieldPath: 'updatedAt',
              setToServerValue: 'REQUEST_TIME',
            },
          ],
        },
      ],
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`REST commit failed (${res.status}): ${body}`);
  }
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
      const restResult = await fetchReflectionViaRest();
      if (restResult) {
        setDocExists(true);
        setReflection(restResult);
      } else {
        setDocExists(false);
      }
      return;
    } catch {
      // Fall back to Firestore SDK if REST fetch fails unexpectedly
    }

    try {
      const snap = await getDoc(doc(db, REFLECTION_COLLECTION, REFLECTION_DOC_ID));
      if (snap.exists()) {
        setDocExists(true);
        setReflection(parseReflectionFields(snap.data()));
      } else {
        setDocExists(false);
      }
    } catch (error) {
      if (isOfflineError(error)) {
        setDocExists(false);
      } else {
        console.warn('Unable to load latest reflection from Firestore:', error);
      }
    } finally {
      setLoadingReflection(false);
    }
  }, []);

  useEffect(() => {
    void refreshReflection().finally(() => setLoadingReflection(false));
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

      const cleanFields = {
        label: normalizeField(draft.label, REFLECTION_LIMITS.labelMax),
        date: normalizeField(draft.date, REFLECTION_LIMITS.dateMax),
        time: normalizeField(draft.time, REFLECTION_LIMITS.timeMax),
        greeting: normalizeField(draft.greeting, REFLECTION_LIMITS.greetingMax),
        quote: normalizeField(draft.quote, REFLECTION_LIMITS.quoteMax),
        updatedBy: currentUser.uid,
      };

      if (
        !cleanFields.label ||
        !cleanFields.date ||
        !cleanFields.time ||
        !cleanFields.greeting ||
        !cleanFields.quote
      ) {
        throw new Error('Sila lengkapkan semua ruangan sebelum menyimpan.');
      }

      try {
        await saveReflectionViaRest(currentUser, cleanFields);
        setDocExists(true);
      } catch (restError) {
        // Only fall back to Firestore SDK on network transport failure; surface permission errors directly
        const restMsg = restError instanceof Error ? restError.message : String(restError);
        if (restMsg.includes('403') || restMsg.includes('PERMISSION_DENIED')) {
          handleFirestoreError(
            restError,
            docExists ? OperationType.UPDATE : OperationType.CREATE,
            REFLECTION_PATH
          );
        }
        try {
          await setDoc(doc(db, REFLECTION_COLLECTION, REFLECTION_DOC_ID), {
            ...cleanFields,
            updatedAt: serverTimestamp(),
          });
          setDocExists(true);
        } catch (sdkError) {
          handleFirestoreError(
            sdkError,
            docExists ? OperationType.UPDATE : OperationType.CREATE,
            REFLECTION_PATH
          );
        }
      }

      setReflection({
        label: cleanFields.label,
        date: cleanFields.date,
        time: cleanFields.time,
        greeting: cleanFields.greeting,
        quote: cleanFields.quote,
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
