# AutonomaZ AI Secure Portal

Next.js App Router portal with public landing page, Google OAuth sign-in, protected workspace dashboard and conversational chat UI.

## Run locally
1. Install Node.js 20+.
2. Copy `.env.example` to `.env.local`.
3. Configure Google OAuth client ID/secret and AUTH_SECRET.
4. In Google Cloud Console, register the authorized redirect URI: `http://localhost:3000/api/auth/callback/google`.
6. Set `GOOGLE_ALLOWED_EMAILS` to a comma-separated allowlist. For a controlled public beta, alternatively set `ALLOW_ANY_GOOGLE_USER=true` intentionally.
7. Configure `AUTONOMAZ_AI_URL` and `AUTONOMAZ_AI_API_KEY` for live assistant responses.
8. Install dependencies, apply `psql "$DATABASE_URL" -f migrations/001_portal_conversations.sql`, then run `npm run dev`.

## Security design
- Auth.js / NextAuth Google OAuth provider.
- Verified Google email required.
- Default deny: users are rejected unless on the email allowlist or explicit public sign-up is enabled.
- JWT-backed server session; protected workspace routes.
- Chat API checks server-side session; agent credentials remain server-side.
- Baseline browser security headers and HTTPS HSTS.
- No Google client secret or agent API key is exposed to the browser.

## Production gates
Set a strong AUTH_SECRET; HTTPS AUTH_URL; restrict Google OAuth audience and allowed email domains/users; configure database-backed sessions/account linking if needed; add tenant mapping/RBAC and audit events; implement rate limiting/WAF and CSRF/origin controls; add conversation persistence and retention; test OAuth callback, session rotation, sign-out, account suspension and security headers. This scaffold is not a completed security certification.
