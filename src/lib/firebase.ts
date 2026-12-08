import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import { getAnalytics, isSupported } from 'firebase/analytics';
import { getFunctions, httpsCallable, connectFunctionsEmulator } from 'firebase/functions';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';
import { getStorage, connectStorageEmulator } from 'firebase/storage';
import { initializeAppCheck, ReCaptchaV3Provider } from 'firebase/app-check';

const firebaseConfig = {
  apiKey: import.meta.env.PUBLIC_FIREBASE_API_KEY,
  authDomain: import.meta.env.PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.PUBLIC_FIREBASE_APP_ID,
  measurementId: import.meta.env.PUBLIC_FIREBASE_MEASUREMENT_ID
};

let appCheckInitialized = false;
let functionsEmulatorConnected = false;
let firestoreEmulatorConnected = false;
let storageEmulatorConnected = false;

export function isEmulatorEnabled() {
  return import.meta.env.PUBLIC_USE_FIREBASE_EMULATOR === 'true';
}

export function isFirebaseConfigured() {
  return Boolean(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId);
}

export function getFirebaseApp(): FirebaseApp {
  if (!isFirebaseConfigured()) {
    throw new Error('Firebase is not configured. Add PUBLIC_FIREBASE_* values in .env before using this integration.');
  }
  return getApps()[0] ?? initializeApp(firebaseConfig);
}

export function ensureAppCheck(app: FirebaseApp) {
  if (appCheckInitialized || typeof window === 'undefined' || isEmulatorEnabled()) return;
  const appCheckKey = import.meta.env.PUBLIC_FIREBASE_APPCHECK_PROVIDER_KEY;
  if (!appCheckKey) return;

  initializeAppCheck(app, {
    provider: new ReCaptchaV3Provider(appCheckKey),
    isTokenAutoRefreshEnabled: true
  });
  appCheckInitialized = true;
}

export async function initializeFirebaseAnalytics() {
  if (typeof window === 'undefined' || !firebaseConfig.measurementId || !isFirebaseConfigured() || isEmulatorEnabled()) return false;

  try {
    if (!(await isSupported())) return false;
    getAnalytics(getFirebaseApp());
    return true;
  } catch {
    return false;
  }
}

export function getFirebaseFirestore() {
  const app = getFirebaseApp();
  const db = getFirestore(app);
  if (isEmulatorEnabled() && !firestoreEmulatorConnected && typeof window !== 'undefined') {
    connectFirestoreEmulator(db, '127.0.0.1', 8080);
    firestoreEmulatorConnected = true;
  }
  return db;
}

export function getFirebaseStorage() {
  const app = getFirebaseApp();
  const storage = getStorage(app);
  if (isEmulatorEnabled() && !storageEmulatorConnected && typeof window !== 'undefined') {
    connectStorageEmulator(storage, '127.0.0.1', 9199);
    storageEmulatorConnected = true;
  }
  return storage;
}

export function getFirebaseFunctions() {
  if (!isFirebaseConfigured()) {
    throw new Error('Firebase is not configured. Add PUBLIC_FIREBASE_* values before submitting enquiries.');
  }

  const app = getFirebaseApp();
  ensureAppCheck(app);

  const functions = getFunctions(app, import.meta.env.PUBLIC_FIREBASE_REGION || 'asia-south1');
  if (isEmulatorEnabled() && !functionsEmulatorConnected && typeof window !== 'undefined') {
    connectFunctionsEmulator(functions, '127.0.0.1', 5001);
    functionsEmulatorConnected = true;
  }
  return functions;
}

export interface EnquirySubmissionPayload {
  requestType?: 'quote' | 'inspection';
  name: string;
  phone: string;
  email?: string;
  city: string;
  propertyType: string;
  areaSqFt?: number | string | null;
  service: string;
  address: string;
  preferredDate: string;
  preferredTime: string;
  notes?: string;
  photoBase64?: string;
  website?: string;
}

export async function submitEnquiry(payload: EnquirySubmissionPayload) {
  const functions = getFirebaseFunctions();
  const submit = httpsCallable(functions, 'submitEnquiry');
  const result = await submit(payload);
  return result.data as { enquiryId: string; reference: string };
}

export function formatFirebaseError(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (!error || typeof error !== 'object') return fallback;
  const err = error as { code?: string; message?: string };
  const code = err.code || '';

  if (code.includes('unavailable') || code.includes('network-request-failed') || err.message === 'Failed to fetch') {
    return 'Unable to reach the server right now. Check your internet connection or start the Firebase Emulator, or call/WhatsApp us directly.';
  }
  if (code.includes('resource-exhausted')) {
    return 'Too many requests from your connection. Please wait a bit or call us directly.';
  }
  if (code.includes('unauthenticated') || code.includes('app-check')) {
    return 'Security verification failed (App Check). Please refresh the page and try again.';
  }
  if (code.includes('permission-denied')) {
    return 'You do not have permission to perform this action.';
  }
  if (code.includes('invalid-credential') || code.includes('wrong-password') || code.includes('user-not-found')) {
    return 'Incorrect email or password.';
  }
  if (code.includes('internal')) {
    const cleanMsg = err.message?.trim();
    return cleanMsg && cleanMsg.toLowerCase() !== 'internal'
      ? cleanMsg
      : 'Server error while processing your request. Make sure the Firebase Emulators finished starting (no pending terminal prompts) and try again.';
  }
  return err.message || fallback;
}
