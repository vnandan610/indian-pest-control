# Indian Pest Control — Build Plan

## Product goal

Build a premium, conversion-focused pest-management website and lightweight admin system with Delhi/NCR local SEO, clear customer journeys, secure lead capture, quote management, and minimal ongoing maintenance.

## Milestone 0 — Foundation (complete)

- Established project folders and conventions.
- Astro + TypeScript + Tailwind configured.
- Public foundation routes and reusable components created.
- Implementation, effort and deployment plans maintained.

## Milestone 1 — Public website foundation

- Reusable layout, header, footer, CTA components, SEO metadata and structured data.
- Home, About, Services, Industries, Treatment Process, Gallery, Blog, FAQs and Contact.
- Dynamic service-detail routes and blog-detail routes.
- Mobile-first design, accessible controls, sitemap and robots.txt.

## Milestone 2 — Lead capture

- Validated public enquiry form.
- Firebase App Check, Honeypot and server-side rate limiting.
- Firestore enquiry collections, Storage photo uploads and audit records.
- Firebase Callable/HTTP Functions for server-side validation.
- Success/error states and email notifications.

## Milestone 3 — Admin portal

- Firebase Authentication and custom role claims.
- Dashboard metrics and searchable/filterable enquiries.
- Status, owner and follow-up workflows.
- CRUD for services, posts, gallery, testimonials, FAQs and contact details.
- Export and audit trails.

## Milestone 4 — Quote workflow

- Enquiry/customer selection.
- Line items, quantity, price, tax and discount calculations.
- Branded preview and PDF generation.
- Quote history/status tracking and secure email delivery.

## Milestone 5 — Quality and launch

- Automated tests and build checks.
- WebP/AVIF assets, lazy loading and Core Web Vitals review.
- Firebase scheduled exports, monitoring and error logging.
- Cloudflare Pages deployment and custom-domain SSL.

## Architecture principles

- Astro static output for fast public pages.
- Reusable TypeScript/Astro components; no unnecessary application framework.
- Firebase for database, authentication, storage and Cloud Functions.
- Cloudflare Pages for CDN-hosted public pages.
- Firebase service-account credentials remain server-side.
- Public Firebase Web configuration is intentionally browser-safe.
- Progressive implementation with verification at every milestone.
- Operational simplicity: structured logs, migrations/seed scripts in Git and few external services.

## Folder conventions

- `src/pages/`: route entry points.
- `src/layouts/`: shared page shells.
- `src/components/`: reusable UI blocks.
- `src/lib/`: Firebase and validation helpers.
- `src/data/`: typed seed/content data.
- `public/`: static assets and generated SEO files.
- `firebase/`: Security rules and Firebase deployment configuration.
- `functions/`: Firebase server-side functions and privileged integrations.
- `tests/`: unit, integration and end-to-end coverage.
- `docs/`: setup, operations and architecture records.

## Traceability rules

- Firestore and Storage rules are reviewed and documented with every data-model change.
- Environment variables are listed in `.env.example` and never committed.
- Integrations expose health/status diagnostics and safe retry behaviour.
- Each milestone ends with build, test and browser verification.
