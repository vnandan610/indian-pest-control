# Firebase configuration record

## Public project values

Add these to `.env` and Cloudflare Pages build variables:

- `PUBLIC_FIREBASE_API_KEY`
- `PUBLIC_FIREBASE_AUTH_DOMAIN`
- `PUBLIC_FIREBASE_PROJECT_ID`
- `PUBLIC_FIREBASE_STORAGE_BUCKET`
- `PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `PUBLIC_FIREBASE_APP_ID`
- `PUBLIC_FIREBASE_MEASUREMENT_ID`
- `PUBLIC_FIREBASE_REGION`
- `PUBLIC_FIREBASE_APPCHECK_PROVIDER_KEY`

Firebase Web configuration identifies the project and is not a privileged credential.
The Analytics measurement ID enables Firebase Analytics in supported browsers. Update the site's privacy notice to disclose analytics before production launch.

## Secret values

Do not place these in public Astro variables:

- Firebase Admin service account private key
- App Check secret/provider configuration
- Email provider API key
- Turnstile secret

Use Firebase Secret Manager or a protected Functions environment for privileged values.

## Data model

- `enquiries`: protected server-created records.
- `spam_limits`: hashed IP and submission-window tracking.
- `audit`: server-created audit events.
- `content`: public-readable, admin-writeable website content.

Direct public enquiry writes are denied. The public callable `submitEnquiry` function performs validation, App Check, rate limiting, photo handling and server-side record creation.

## Initial deployment

```bash
firebase login
firebase use --add
firebase deploy --only firestore:rules,storage
cd functions && npm install && cd ..
firebase deploy --only functions
```

## First admin account

Create the first account in Firebase Authentication. Set an `admin: true` custom claim using a one-time protected setup script or secure admin workflow. Never add admin claims in Firestore or browser code.

## Admin dashboard setup

1. Create the administrator account in Firebase Authentication.
2. Authenticate the local Firebase CLI and set the project:

```bash
firebase login
firebase use --add
```

3. Grant the one-time admin custom claim:

```bash
npm run admin:set -- administrator@example.com
```

4. Ask the user to sign out and sign back in so the browser receives the refreshed claim.

The `/admin` route redirects unauthenticated or non-admin users to `/admin/login`. Enquiry updates are made only through the audited `updateEnquiry` callable function. Direct Firestore updates remain denied.

## Quote workflow

Store the Resend credential in Firebase Secret Manager:

```powershell
firebase functions:secrets:set RESEND_API_KEY
```

The `sendQuote` function explicitly binds this secret. Set `EMAIL_FROM` in `functions/.env` to a sender address verified with Resend; never put the provider API key in that file. Quote totals are recalculated by the server, and PDFs are uploaded privately to Firebase Storage. Direct quote and PDF writes remain denied to browser clients.
