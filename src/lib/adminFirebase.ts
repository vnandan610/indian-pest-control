import { getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut, connectAuthEmulator, type User } from 'firebase/auth';
import { getFirebaseApp, getFirebaseFirestore, getFirebaseStorage, isEmulatorEnabled } from './firebase';

let authEmulatorConnected = false;

export function getAdminFirebase() {
  const app = getFirebaseApp();
  const auth = getAuth(app);
  if (isEmulatorEnabled() && !authEmulatorConnected && typeof window !== 'undefined') {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    authEmulatorConnected = true;
  }
  return { auth, db: getFirebaseFirestore(), storage: getFirebaseStorage() };
}

export async function loginAdmin(email: string, password: string) {
  const { auth } = getAdminFirebase();
  const credential = await signInWithEmailAndPassword(auth, email, password);
  await credential.user.getIdToken(true);
  const result = await credential.user.getIdTokenResult();
  if (result.claims.admin !== true) {
    await signOut(auth);
    throw new Error('This account does not have administrator access. Run `npm run admin:set -- <email>` and sign in again.');
  }
  return credential.user;
}

export function observeAdmin(callback: (user: User | null, isAdmin: boolean) => void) {
  const { auth } = getAdminFirebase();
  return onAuthStateChanged(auth, async (user) => {
    if (!user) {
      callback(null, false);
      return;
    }
    try {
      const result = await user.getIdTokenResult();
      callback(user, result.claims.admin === true);
    } catch {
      callback(user, false);
    }
  });
}

export async function logoutAdmin() {
  const { auth } = getAdminFirebase();
  await signOut(auth);
}
