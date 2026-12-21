# Cloudflare Full-Suite CMS Setup Guide (`cms_p0`)

`/admin/cms` and `/new` use PostgreSQL for content and Cloudflare R2 for media. Development can use isolated local PGlite and R2 mirrors instead.

## Production rollout order

1. Back up existing catalogue and CMS data and inventory media objects before any migration. Do not reseed or replace the product catalogue. Confirm which database each production connection targets; check for existing CMS assets before changing buckets.
2. Deploy the release with shared admin login first. Before connecting it to new CMS tables, verify that unauthenticated `/admin/cms` redirects to the account page and `/admin/cms/api/status` returns 401. Check that no reachable older deployment exposes the open CMS demo against the target database. Keep the legacy root site in service. If CMS is already configured but tables are missing, `/new` may remain unavailable until migration; schedule this step accordingly.
3. Apply the CMS migration below and [the inquiry migration](inquiries.sql) as the database owner. Configure the least-privilege CMS connection and the server-only inquiry settings from `.env.example` in Vercel. Keep the interactive Auth key and inquiry service-role key separate. Recheck administrator sign-in with TOTP and editor access without administrator privileges.
4. Configure R2 and Turnstile, then verify private PDF upload and authorized preview, published download, withdrawal, and a controlled test inquiry in an approved environment. A configured badge means credentials or settings are present; it is not a cloud health check. Verify actual CMS reads, a publish/rollback, and persistence across requests before acceptance.
5. Confirm the legacy homepage canonical, robots sitemap URL and sitemap entries use `https://www.hsmsensor.com`. Check that `/new` and its subpages return `X-Robots-Tag: noindex, nofollow` and stay out of the sitemap. Leave the root-site switch and removal of noindex for a separate launch.

## 1. Database Migration (`cms_p0`)
Apply `docs/cms-p0.sql` against the target PostgreSQL database (`CMS_DATABASE_URL`, or `CATALOGUE_DATABASE_URL` if shared) as the owner. The migration expects the existing application role `hsm_catalogue_app`. The app seeds missing `/new` documents on first access without replacing existing records or relisting withdrawn content.

## 2. Cloudflare R2 Bucket (Images, Smart-Crop Renditions, PDFs, HD Videos)
1. Create an R2 bucket in Cloudflare Dashboard or via `cf`:
   ```bash
   cf r2 bucket create hsm-cms-media
   ```
2. Attach a Custom Domain (recommended, e.g. `https://media.caraicrm.com`) so objects are delivered through Cloudflare CDN with zero egress fees.
3. Configure Bucket CORS for browser direct uploads (presigned `PUT` for HD videos/large PDFs). Note that Cloudflare R2 requires explicit `content-type` in `AllowedHeaders`:
   ```json
   [
     {
       "AllowedOrigins": [
         "https://www.hsmsensor.com",
         "http://127.0.0.1:3218",
         "http://localhost:3000"
       ],
       "AllowedMethods": ["PUT", "GET", "HEAD"],
       "AllowedHeaders": ["content-type"],
       "ExposeHeaders": ["etag"],
       "MaxAgeSeconds": 3600
     }
   ]
   ```
4. Create a separate private bucket for PDFs. Set CLOUDFLARE_R2_DOCUMENT_BUCKET to its name, disable public access, and apply the same upload CORS rules using the actual site origin. Scope the R2 token to object read/write on both buckets. Configure expiration for temporary objects under cms/uploads/document/.
5. Before switching an existing site, copy existing PDF objects to the private bucket with their original keys, verify them and retire public copies and cached links. In the CMS, associate PDFs with a product line or news article. Public downloads require both a public asset and a published, listed page. Local development uses the local mirror.

## 3. Environment Variables (Vercel / Server-Only)

```bash
# Database (optional if CATALOGUE_DATABASE_URL is already set)
CMS_DATABASE_URL=postgresql://...

# Cloudflare R2 Object Storage (S3v4 compatible, region: auto)
CLOUDFLARE_R2_ACCOUNT_ID=<32-char-account-id>
CLOUDFLARE_R2_BUCKET=hsm-cms-media
CLOUDFLARE_R2_DOCUMENT_BUCKET=hsm-cms-documents
CLOUDFLARE_R2_ACCESS_KEY_ID=<r2-access-key-id>
CLOUDFLARE_R2_SECRET_ACCESS_KEY=<r2-secret-access-key>
# Optional: custom domain bound to R2 bucket (no trailing slash)
CLOUDFLARE_R2_PUBLIC_URL=https://media.caraicrm.com

# Optional: Cloudflare Image Transformations (/cdn-cgi/image/...) on your custom domain
# When enabled, focal-point smart crops are computed at Cloudflare's edge using
# gravity=(x=<focalX>,y=<focalY>),fit=cover,format=auto.
# When false/unset, /api/cms/media/[id]?preset=... crops via sharp and caches WebP renditions in R2.
CLOUDFLARE_IMAGE_TRANSFORMS_ENABLED=false
CLOUDFLARE_IMAGE_ZONE_URL=https://media.caraicrm.com

# Optional: Cloudflare Zone Edge Cache Purge on CMS Publish / Rollback
CLOUDFLARE_ZONE_ID=<zone-id>
CLOUDFLARE_API_TOKEN=<zone-cache-purge-token>
NEXT_PUBLIC_SITE_URL=https://www.hsmsensor.com

# Optional: Cloudflare Turnstile Bot Protection for /new/contact & /api/inquiries
NEXT_PUBLIC_TURNSTILE_SITE_KEY=<turnstile-site-key>
TURNSTILE_SECRET=<turnstile-secret-key>
TURNSTILE_HOSTNAMES=www.hsmsensor.com
```
