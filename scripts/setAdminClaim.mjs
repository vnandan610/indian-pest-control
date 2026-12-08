import fs from 'node:fs';
import path from 'node:path';
import { initializeApp, applicationDefault, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

function loadDotEnv() {
  const envPath = path.resolve(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    let value = trimmed.slice(eqIndex + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (!(key in process.env)) process.env[key] = value;
  }
}

loadDotEnv();

const args = process.argv.slice(2);
const useEmulatorFlag = args.includes('--emulator');
const email = args.find((arg) => !arg.startsWith('--'));

if (!email) {
  console.error('Usage: npm run admin:set -- user@example.com [--emulator]');
  process.exit(1);
}

if (useEmulatorFlag || process.env.PUBLIC_USE_FIREBASE_EMULATOR === 'true') {
  if (!process.env.FIREBASE_AUTH_EMULATOR_HOST) {
    process.env.FIREBASE_AUTH_EMULATOR_HOST = '127.0.0.1:9099';
  }
}

const projectId = process.env.PUBLIC_FIREBASE_PROJECT_ID || process.env.GCLOUD_PROJECT;
const serviceAccountEnv = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();

let appOptions = {};
if (process.env.FIREBASE_AUTH_EMULATOR_HOST) {
  appOptions = { ...(projectId ? { projectId } : {}) };
  console.log(`Connecting to Auth Emulator at ${process.env.FIREBASE_AUTH_EMULATOR_HOST}...`);
} else if (serviceAccountEnv) {
  const rawJson = serviceAccountEnv.startsWith('{')
    ? serviceAccountEnv
    : fs.readFileSync(path.resolve(process.cwd(), serviceAccountEnv), 'utf8');
  appOptions = {
    credential: cert(JSON.parse(rawJson)),
    ...(projectId ? { projectId } : {})
  };
} else {
  appOptions = {
    credential: applicationDefault(),
    ...(projectId ? { projectId } : {})
  };
}

initializeApp(appOptions);

try {
  const user = await getAuth().getUserByEmail(email);
  await getAuth().setCustomUserClaims(user.uid, { admin: true });
  console.log(`Admin claim granted to ${email} (uid: ${user.uid}).`);
  console.log('The user must sign out and sign back in to refresh their ID token.');
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
