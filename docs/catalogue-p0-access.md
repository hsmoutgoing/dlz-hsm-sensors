# Shared administration access (P0)

The catalogue, CMS and inquiry workbenches share `/admin/catalogue/account`. The former inquiry password and CMS sandbox role selector no longer grant access. Users must sign in again after the cookie scope changes. Every protected page, asset, route handler and Server Action must check `getCatalogueActor()` or its CMS adapter `getCmsActor()` and enforce the role required for the operation. UI visibility is not authorization.

Only a `publisher` can read or update customer inquiries or manually trigger scheduled publishing. The latter uses `POST /admin/cms/api/publish-due`; the separate scheduler endpoint `/api/cms/cron/publish` requires a server-supplied `Authorization: Bearer <CRON_SECRET>` header and never authenticates with browser cookies.

Both `editor` and `publisher` can upload images, edit and preview drafts, and submit them for review. Only a `publisher` can reject a submission, approve publication, or roll back. A publisher may approve their own submission, but must still submit the draft and explicitly approve that exact revision. Neither role may edit a pending submission in place.

## Local review

Use a loopback-only `next dev` server. Add these server-only variables to the gitignored `.env.development.local` without changing any inquiry settings, then restart the server:

| Variable | Value |
| --- | --- |
| `CATALOGUE_LOCAL_EDITOR_PASSWORD` | Unique password for the `editor` username, at least 12 characters. |
| `CATALOGUE_LOCAL_PUBLISHER_PASSWORD` | Different password for the `publisher` username, at least 12 characters. |
| `CATALOGUE_LOCAL_SESSION_SECRET` | Independent random secret, at least 32 characters. |

Use randomly generated values and keep them out of commits, browser logs, and chat. Both accounts must be configured, and no two values may match. Local credentials are only recognized when `NODE_ENV` is `development`; there is no local fallback in a production build. A local publisher session models the publisher role for review only; it does not simulate or satisfy production MFA.

Sign in as `editor` or `publisher` on the account page. The roles are assigned to the accounts, not selected on the form. Use separate browser profiles (for example, a normal window and a private window) to test both accounts at once: tabs in the same profile share the administration cookie. Local sessions expire after eight hours, can be revoked immediately by signing out of that session, and are invalidated by server restart or rotation of the corresponding password or session secret. Five failed attempts at one account or ten across both accounts lock that scope until its ten-minute window resets. This throttle and the session registry are local to the dev process, not a shared production store.

## Managed production access (opt-in)

The production connector uses Supabase Auth's GoTrue REST API. It is disabled by default, and local credentials are never consulted. Keep it disabled until the checks below pass in a dedicated HTTPS staging deployment.

1. In the Supabase project used for catalogue authentication, disable public user sign-ups and unused sign-in methods. Invite individual accounts through the Supabase dashboard or an administrator-controlled provisioning flow. Invite acceptance and password setup/reset are managed outside the catalogue site; it has no registration or recovery endpoints.
2. Give each account only its required role by setting trusted `app_metadata.catalogue_role` to exactly `editor` or `publisher` using an administrative tool. Do not set roles in `user_metadata`, and do not reuse a shared email/password. To revoke access, remove that app metadata value, disable the account, or both.
3. Enable TOTP MFA in Supabase. Before assigning a publisher role, have the invited account enroll and verify its TOTP factor in the administrator-approved provisioning flow. The catalogue does not enroll factors. It challenges the first verified TOTP factor; enroll one per publisher for predictable sign-in. To recover from a lost authenticator, revoke publishing access, follow the organization's identity verification and factor reset process, then restore the role after enrollment.
4. Configure server-only deployment variables. Use `CATALOGUE_AUTH_SUPABASE_URL` for the HTTPS project origin (no path); `CATALOGUE_AUTH_SUPABASE_KEY` for a publishable or legacy `anon` key (never the service-role key); and `CATALOGUE_AUTH_SESSION_SECRET` for 32 independently generated random bytes encoded as 64 hex characters. Set `CATALOGUE_AUTH_ENABLED=true` only in the deployment being tested or explicitly enabled. Use separate credentials and secrets for environments. The service-role key used for inquiry storage is not a sign-in credential.
5. In staging, verify an invited editor can sign in with a password but cannot publish, a user without the allowed app metadata cannot enter even with the same role in user metadata, a publisher cannot open catalogue pages/actions after the password step alone, and a publisher with a verified TOTP can sign in, edit, upload, submit, and publish. Check wrong and expired codes, a removed role/factor, Auth failure, and sign-out. Supabase Auth applies its own rate limits; review these for the deployment, as sign-in attempts are proxied by the application server.

The server exchanges the password for a provider token and verifies it through GoTrue's `/user` endpoint before trusting the user or their role. Publisher requests also require AAL2 and an enrolled verified TOTP factor. Passwords and TOTP codes are sent to Server Actions, not directly from the browser to Supabase. Only encrypted, authenticated, HttpOnly, Secure, SameSite=Strict cookies scoped to `/admin` reach the browser. The MFA challenge is valid for at most two minutes; an administration session lasts no more than 15 minutes (or the provider access token lifetime, whichever is shorter), with no refresh token stored. Sign-out clears the shared administration cookies and requests local GoTrue session revocation. Do not rely on sign-out alone to revoke an already issued managed access token immediately; remove the user's server-side role for an access emergency. Each protected request rechecks live role and identity, and denies access if Auth cannot verify them.

## Integration

- `/admin/catalogue/account` defaults to `/admin/catalogue`. Other allowed return targets are `?next=dashboard`, `?next=cms`, `?next=review`, and `?next=inquiries`. Only administrators can enter review and inquiries.
- `getCatalogueActor(): Promise<CatalogueActor | null>` returns only `id`, `label`, and `role`. `isCatalogueAuthConfigured(): boolean` reports local or managed configuration, not provider health.
- Pass `signOutCatalogueAction(formData: FormData): Promise<void>` from `src/app/admin/catalogue/account/actions.ts` directly to a form's `action`. It signs out of all three workbenches and redirects to the shared sign-in page.
- Keep interactive administration endpoints under `/admin` so the scoped cookies reach them. Do not log submitted credentials, codes, cookies, or provider tokens.
