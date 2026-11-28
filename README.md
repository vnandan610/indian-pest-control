# Indian Pest Control Website

Astro + TypeScript + Tailwind website for Indian Pest Control, a Delhi/NCR pest-management business established in 2002.

## Current milestone

- Astro static site foundation
- Reusable layout, header and footer components
- Public website routes and dynamic service pages
- Tailwind responsive styling
- Local SEO metadata and sitemap support
- Firebase backend architecture and enquiry implementation underway

## Commands

```bash
npm install
npm run dev
npm run check
npm run build
npm run preview
```

See `docs/SETUP.md` for Firebase and Cloudflare Pages setup.

## Architecture

- Astro static output for public pages
- Tailwind for responsive UI
- Firebase Authentication, Firestore, Storage and Cloud Functions for backend services
- Cloudflare Pages for public hosting and CDN
- Server-side service-account credentials and email-provider secrets only

## Security boundary

Firebase public Web configuration may appear in browser code. Service-account private keys, email credentials and App Check secrets must remain in server or Cloud Function secrets. Browser code must not create privileged custom claims or read protected records directly.
