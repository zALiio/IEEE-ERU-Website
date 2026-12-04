# Admin Authentication and Supabase RLS Audit

**Audit date:** 2026-12-04

**Scope:** Read-only source review for migration planning. No files, environment variables, or database settings were changed during the audit, and no SQL or migrations were executed.

## Executive summary

The dashboard uses a custom environment-variable username/password login and a signed cookie. It does not create a Supabase Auth session. Admin CRUD requests are sent from the browser using the Supabase anon client, so Supabase RLS cannot identify the custom-cookie admin. This explains why an insert may be rejected when the remote RLS policy expects an authenticated admin.

No source-confirmed data-access exploit could be established. The repository does not contain the deployed PostgreSQL grants, RLS policies, storage policies, or project configuration, so the public read-only guarantee and the reported anon grants cannot be independently verified.

## Findings

| # | Severity | File | Lines | Vulnerability | Confidence |
|---|----------|------|-------|---------------|------------|
| 1 | 🟡 MEDIUM | [AdminRoute.jsx](./src/components/AdminRoute.jsx#L12), [supabaseClient.js](./src/lib/supabaseClient.js#L5), [AdminDashboard.jsx](./src/pages/AdminDashboard.jsx#L532) | 12–25; 5–6; 532–543 | The custom login gates the dashboard UI but does not establish a Supabase Auth session. Dashboard writes use the anon client, so RLS cannot identify the logged-in admin. Actual anonymous write access depends on remote grants and policies and is UNKNOWN. | 9/10 |
| 2 | 🟠 HIGH | Supabase remote configuration (not in repository) | UNKNOWN | User-reported anon grants include INSERT, UPDATE, DELETE, and TRUNCATE. If confirmed on reachable tables, this is a serious overprivilege. The actual grants, RLS policies, and API reachability were not independently verified. RLS does not restrict PostgreSQL TRUNCATE privileges; whether an API/RPC exposes that operation is UNKNOWN. | 3/10 |
| 3 | ⚪ LOW | [admin-logout.js](./api/admin-logout.js#L3), [AdminRoute.jsx](./src/components/AdminRoute.jsx#L12) | 3–10; no frontend caller found | A logout API exists, but no frontend call to it was found. The signed cookie may remain valid for up to eight hours rather than being explicitly revoked through the UI. | 8/10 |

## Project structure

- **Application entry:** [index.html](./index.html#L15) loads [src/main.jsx](./src/main.jsx#L1), which mounts the React application. [src/App.jsx](./src/App.jsx#L1) provides the router and page routes. [vite.config.js](./vite.config.js#L1) configures Vite; [vercel.json](./vercel.json#L1) rewrites requests to the SPA entrypoint.
- **Dashboard route:** `/dashboard` renders [src/components/AdminRoute.jsx](./src/components/AdminRoute.jsx#L12), which conditionally renders [src/pages/AdminDashboard.jsx](./src/pages/AdminDashboard.jsx#L38).
- **Admin API handlers:** [api/admin-login.js](./api/admin-login.js#L4), [api/admin-session.js](./api/admin-session.js#L3), and [api/admin-logout.js](./api/admin-logout.js#L3) handle login, session checks, and cookie expiry. [api/_admin-auth.js](./api/_admin-auth.js#L1) supplies shared signing, verification, and cookie helpers.
- **Supabase client:** [src/lib/supabaseClient.js](./src/lib/supabaseClient.js#L5) creates the browser client. [src/api/supabase.js](./src/api/supabase.js#L1) is a client re-export, not a server API.
- **Supabase Edge Function:** [supabase/functions/google-sheets-sync/index.ts](./supabase/functions/google-sheets-sync/index.ts#L1) forwards a POST payload to a configured webhook; it is separate from dashboard authentication.
- **Database configuration:** No SQL migrations or `supabase/config.toml` were found in the repository. Remote grants, RLS policies, and storage policies are UNKNOWN.

## Current authentication flow

1. [src/components/Navbar.jsx](./src/components/Navbar.jsx#L17) implements a hidden multi-click admin entry and posts login credentials to `/api/admin-login`. [src/components/AdminRoute.jsx](./src/components/AdminRoute.jsx#L12) also checks the session on mount and presents a login form when unauthenticated.
2. [api/admin-login.js](./api/admin-login.js#L10) reads `ADMIN_USERNAME` and `ADMIN_PASSWORD` from server environment variables and compares them directly to submitted values using a timing-safe equality helper. Their values were not accessed or included in this report. Passwords are not hashed in this flow.
3. On success, the API sets a signed cookie. [api/_admin-auth.js](./api/_admin-auth.js#L5) sets an eight-hour expiry; the cookie is `HttpOnly`, `SameSite=Lax`, and marked `Secure` in production.
4. The dashboard authentication flag and login form values are held in React state. No admin credentials or auth flag are stored in localStorage or sessionStorage. The browser-managed cookie persists across refreshes, and `/api/admin-session` verifies it when `AdminRoute` mounts. The only localStorage use found is the theme preference in [src/context/ThemeContext.jsx](./src/context/ThemeContext.jsx#L15).
5. No Supabase Auth sign-in, session listener, or Supabase session-storage handling was found. The custom cookie does not authenticate Supabase requests.
6. The dashboard route is a client-side UI gate and can be forced by changing frontend state. That does not itself grant database access; database protection depends on the remote RLS and grants. Those policies were not available for review.
7. [src/lib/supabaseClient.js](./src/lib/supabaseClient.js#L5) uses the `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` environment variable names. Admin writes such as the `high_board` insert in [src/pages/AdminDashboard.jsx](./src/pages/AdminDashboard.jsx#L532) use this browser client. The public board also reads `high_board` in [src/components/HighBoard.jsx](./src/components/HighBoard.jsx#L11).
8. The logout endpoint expires the cookie, but no frontend caller was found. Whether login has rate limiting or additional protections outside the inspected source is UNKNOWN.

## Migration considerations

- Establish a real Supabase Auth session before relying on `authenticated` RLS policies for admin actions.
- Verify grants and policies for `anon`, authenticated non-admins, and admins on every table and storage bucket. Keep public access read-only where intended, and remove unnecessary mutation and truncate privileges.
- Assign admin authorization through a trusted mechanism; do not rely on client-controlled user metadata.
- Keep any service-role key exclusively server-side. The current browser client uses the anon key.
- Confirm production environment values and remote policies separately; neither is verifiable from this repository.
