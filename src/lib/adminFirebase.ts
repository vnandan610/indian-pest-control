import { getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getFirebaseApp } from './firebase';

export function getAdminFirebase() {
  const app = getFirebaseApp();
  return { auth: getAuth(app), db: getFirestore(app) };
}

export async function loginAdmin(email: string, password: string) {
  const { auth } = getAdminFirebase();
  const credential = await signInWithEmailAndPassword(auth, email, password);
  await credential.user.getIdToken(true);
  const result = await credential.user.getIdTokenResult();
  if (result.claims.admin !== true) {
    await signOut(auth);
    throw new Error('This account does not have administrator access.');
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
    const result = await user.getIdTokenResult();
    callback(user, result.claims.admin === true);
  });
}

export async function logoutAdmin() {
  const { auth } = getAdminFirebase();
  await signOut(auth);
}
