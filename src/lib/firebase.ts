import { initializeApp, getApps } from 'firebase/app';
import { getAnalytics, isSupported } from 'firebase/analytics';
import { getFunctions, httpsCallable } from 'firebase/functions';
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

export function isFirebaseConfigured() {
  return Boolean(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId);
}

export function getFirebaseApp() {
  if (!isFirebaseConfigured()) {
    throw new Error('Firebase is not configured. Add PUBLIC_FIREBASE_* values before using this integration.');
  }
  return getApps()[0] ?? initializeApp(firebaseConfig);
}

export async function initializeFirebaseAnalytics() {
  if (typeof window === 'undefined' || !firebaseConfig.measurementId || !isFirebaseConfigured()) return false;

  try {
    if (!(await isSupported())) return false;
    getAnalytics(getFirebaseApp());
    return true;
  } catch {
    return false;
  }
}

export function getFirebaseFunctions() {
  if (!isFirebaseConfigured()) {
    throw new Error('Firebase is not configured. Add PUBLIC_FIREBASE_* values before submitting enquiries.');
  }

  const app = getApps()[0] ?? initializeApp(firebaseConfig);
  const appCheckKey = import.meta.env.PUBLIC_FIREBASE_APPCHECK_PROVIDER_KEY;

  if (appCheckKey && typeof window !== 'undefined') {
    initializeAppCheck(app, { provider: new ReCaptchaV3Provider(appCheckKey), isTokenAutoRefreshEnabled: true });
  }

  return getFunctions(app, import.meta.env.PUBLIC_FIREBASE_REGION || 'asia-south1');
}

export async function submitEnquiry(payload: Record<string, unknown>) {
  const functions = getFirebaseFunctions();
  const submit = httpsCallable(functions, 'submitEnquiry');
  const result = await submit(payload);
  return result.data as { enquiryId: string; reference: string };
}
