# HSM Sensor — English site

Production build of `www.hsmsensor.com`. Next.js 16 (App Router), React 19,
Tailwind v4, TypeScript. The existing site remains at `/`; the bilingual
version at `/new` uses the CMS and is not indexed until launch.

## Running it

```bash
npm install
cp .env.example .env.local     # fill in what you have; most entries are optional
npm run dev
```

`npm run build` runs `scripts/build-redirects.mjs` first, which regenerates
`src/redirects.data.json` from the product modules. Run it again after adding
or renaming a product, or the old-site redirects will drift.

## What is here

| Route | Content |
| --- | --- |
| `/` | Hero with procedural 3D scene, families, featured models, industries |
| `/products` | All 66 models with client-side search and family filter |
| `/products/[category]` | Ten families, each with its own copy |
| `/products/[category]/[slug]` | Spec table, applications, related models |
| `/industries` | Six industries with the failure modes that decide the spec |
| `/custom` | What the factory can change, and how a custom order runs |
| `/about` | Company, principles, capabilities |
| `/resources` | Output-signal and level-principle references, IP ratings |
| `/contact` | RFQ form, prefilled when arriving from a product page |
| `/blog`, `/blog/[slug]` | English selection notes, worked examples, linked models and model-specific RFQs |
| `/new/contact` | Enquiry form with optional published model, product line or industry and quantity |
| `/admin/catalogue/account` | Shared sign-in for catalogue, CMS and enquiries; production publishers require TOTP |
| `/admin`, `/admin/catalogue` | Product drafts, review, approval and listing |
| `/admin/cms` | Site content editing, review and publication |
| `/admin/inquiries` | Publisher-only enquiry search, filters, details and status changes |
| `/privacy`, `/terms` | Legal |

Contact includes an opt-in map; About includes a captioned catalogue introduction. The HWS10 page includes an interactive, explicitly non-dimensional schematic. See [release and intake guidance](docs/design-plan/catalogue-release.md).

## Enquiries

`POST /api/inquiries` validates with Zod, discards honeypot submissions, returns
429 for too-fast submissions and rate-limits per IP. For optional Turnstile,
configure both `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET` or neither.

Create `public.inquiries` with [the inquiry SQL](docs/inquiries.sql). Production
requires server-only `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`; if storage
is unavailable or unconfirmed the endpoint returns 503. Only development and
tests may use temporary in-process storage without these settings. Temporary
records are lost on restart and do not trigger notifications.

Both forms reuse the request UUID for unchanged retries in the same form and
require a matching receipt. PostgREST ignores duplicate primary keys, then the
server verifies the stored fields before acknowledging a retry. Email and
WhatsApp alerts are best effort, only after a new durable insert. The new
form resolves published model, series and industry references on the server.

See [shared administration access](docs/catalogue-p0-access.md) for sign-in,
roles, and session settings. Never put secrets in `NEXT_PUBLIC_` variables.
See [CMS deployment and rollout](docs/cloudflare-cms-setup.md) for the safe
deployment order, database migration and private PDF storage setup.

## Content rules

Two things to keep true when editing copy:

1. **No unverifiable claims.** The legacy site states no founding year, no
   lead times and no certificate numbers. `site.founded` is `null` for that
   reason and renders out of the header and footer; filling it in is a
   decision for the business, not a placeholder to guess at.
2. **Specs come from the catalogue.** Values in `src/lib/products/*.ts` are
   transcribed from the original datasheets. A number added from memory is
   worse than no number.

## Images

`public/images/products/` holds 79 product images named by slug. Three
models still use generated SVG placeholders (`hsm41` has since been replaced
by a photo); HWS10, HWT10 and TPS10 are the manufacturer's own line drawings,
not photography. Replacing them needs real photos of those exact models.
