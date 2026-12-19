# Beginner setup guide

## 1. Install required tools

Install the current LTS version of Node.js from https://nodejs.org/ and Firebase CLI:

```bash
npm install -g firebase-tools
```

Verify both tools:

```bash
node --version
npm --version
firebase --version
```

## 2. Install dependencies

```bash
npm install
cd functions && npm install
cd ..
```

## 3. Configure environment values

Copy `.env.example` to `.env` and fill the public Firebase Web configuration, Analytics measurement ID and contact values. The Firebase settings provided for the Indian Pest Control web app are already entered in the local `.env` file.

Firebase Web API keys are browser-safe configuration. Keep these server-side only:

- `FIREBASE_SERVICE_ACCOUNT_JSON`
- `TURNSTILE_SECRET_KEY`
- `RESEND_API_KEY`

Never expose a service-account private key or provider secret in an Astro `PUBLIC_*` variable.

## 4. Firebase setup

1. Run `firebase login`.
2. Run `firebase use --add` and select the project.
3. Enable Authentication with Email/Password.
4. Create Firestore and Cloud Storage in the same region.
5. Deploy rules:

```bash
firebase deploy --only firestore:rules,storage
```

6. Deploy functions:

```bash
firebase deploy --only functions
```

Enable App Check and register the production domain for reCAPTCHA Enterprise or reCAPTCHA v3.

## 5. Set up quote email safely

The Resend API key is a Firebase Secret Manager secret. From the project folder run:

```powershell
firebase functions:secrets:set RESEND_API_KEY
```

When prompted, paste the Resend API key directly into the terminal. Do not put it in `.env`, source code, or Cloudflare Pages variables.

Set the sender email separately. Copy `functions/.env.example` to `functions/.env`, then edit `EMAIL_FROM` to a sender address verified with Resend. The local `.env` file is ignored by Git.

To test sending **real emails** locally in the Firebase Emulator, create `functions/.secret.local` (also ignored by Git) with:

```env
RESEND_API_KEY=re_your_api_key_here
```

And if you haven't verified your own domain on Resend yet, set `EMAIL_FROM=Indian Pest Control <onboarding@resend.dev>` in `functions/.env` for testing (Resend's sandbox lets you send test emails to your own Resend account email). Without `RESEND_API_KEY`, the emulator simulates email delivery so you can still test the workflow.

Deploy the function after setting these values:

```powershell
firebase deploy --only functions
```

## 6. Test end-to-end locally with Firebase Emulators

Before deploying, you can test the entire website (public quote form, admin login, enquiry management, PDF quote generation, and Storage uploads) locally on your machine:

1. In `.env`, temporarily set `PUBLIC_USE_FIREBASE_EMULATOR=true`.
2. Terminal 1 — start Firebase Emulators:
   ```powershell
   firebase emulators:start
   ```
   (Emulator UI runs at `http://127.0.0.1:4000`.)
3. Terminal 2 — start the Astro dev server:
   ```powershell
   npm run dev
   ```
   Open `http://localhost:4321/quote` to submit a test quote request.
4. Create an admin account in the Auth Emulator (`http://127.0.0.1:4000/auth`) and grant the admin role:
   ```powershell
   npm run admin:set -- admin@indianpestcontrol.in --emulator
   ```
5. Sign in at `http://localhost:4321/admin/login`, manage enquiries, and build PDF quotes at `/admin/quotes`.
6. Before deploying to production, set `PUBLIC_USE_FIREBASE_EMULATOR=false` in `.env`.

## 7. Start locally (against live Firebase)

```bash
npm run dev
```

Open the local address printed by Astro, usually `http://localhost:4321`.

## 8. Check the site

```bash
npm run check
npm run build
npm run preview
```

## 8. Cloudflare Pages deployment

1. Push the repository to GitHub.
2. In Cloudflare Pages, create a project connected to the repository.
3. Set build command to `npm run build`.
4. Set output directory to `dist`.
5. Add public `PUBLIC_*` Firebase values and contact values in Pages settings.
6. Connect the production domain and enable HTTPS.

Do not add Firebase service-account, email-provider or App Check secret keys to Cloudflare Pages public variables.

## Maintenance principles

- Keep Firestore and Storage rules in version control.
- Deploy Firebase functions and rules through the Firebase CLI.
- Never create privileged roles only in browser code; custom claims require an authenticated admin function.
- Review Firebase Error Reporting and function logs after releases.
- Add each public route to tests and navigation checks.
