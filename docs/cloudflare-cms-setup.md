# Cloudflare Full-Suite CMS Setup Guide (`cms_p0`)

`/admin/cms` and `/new-fresh` integrate Cloudflare's full media & edge suite with automatic zero-config local simulation (`.cms-p0/` PGlite + `.cms-r2-local/` R2 mirror + `sharp` focal-point crops) during local development.

## 1. Database Migration (`cms_p0`)
Apply `docs/cms-p0.sql` once against your cloud PostgreSQL database (`CATALOGUE_DATABASE_URL` or dedicated `CMS_DATABASE_URL`) as the database owner role. The app seeds the initial `/new-fresh` documents idempotently on first boot.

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
         "https://hsm.caraicrm.com",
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
4. Create an R2 API Token scoped strictly to Object Read & Write on `hsm-cms-media`.

## 3. Environment Variables (Vercel / Server-Only)

```bash
# Database (optional if CATALOGUE_DATABASE_URL is already set)
CMS_DATABASE_URL=postgresql://...

# Cloudflare R2 Object Storage (S3v4 compatible, region: auto)
CLOUDFLARE_R2_ACCOUNT_ID=<32-char-account-id>
CLOUDFLARE_R2_BUCKET=hsm-cms-media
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
NEXT_PUBLIC_SITE_URL=https://hsm.caraicrm.com

# Optional: Cloudflare Turnstile Bot Protection for /new-fresh/contact & /api/inquiries
NEXT_PUBLIC_TURNSTILE_SITE_KEY=<turnstile-site-key>
TURNSTILE_SECRET=<turnstile-secret-key>
TURNSTILE_HOSTNAMES=hsm.caraicrm.com
```
