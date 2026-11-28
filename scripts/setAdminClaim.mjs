import { initializeApp, applicationDefault } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const email = process.argv[2];

if (!email) {
  console.error('Usage: npm run admin:set -- user@example.com');
  process.exit(1);
}

initializeApp({ credential: applicationDefault() });

try {
  const user = await getAuth().getUserByEmail(email);
  await getAuth().setCustomUserClaims(user.uid, { admin: true });
  console.log(`Admin claim granted to ${email}. The user must sign out and sign back in.`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
