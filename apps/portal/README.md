# AutonomaZ AI Secure Portal

Next.js App Router portal with public landing page, Google OAuth sign-in, protected workspace dashboard and conversational chat UI.

## Run locally
1. Install Node.js 20+.
2. Copy `.env.example` to `.env.local`.
3. Start local PostgreSQL from this folder with `docker compose up -d` (host port 5433).
4. Configure Google OAuth client ID/secret and a strong AUTH_SECRET.
5. In Google Cloud Console, register the authorized redirect URI: `http://localhost:3000/api/auth/callback/google`.
6. Set `GOOGLE_ALLOWED_EMAILS` to a comma-separated allowlist. For a controlled public beta, alternatively set `ALLOW_ANY_GOOGLE_USER=true` intentionally.
7. Configure `AUTONOMAZ_AI_URL` and `AUTONOMAZ_AI_API_KEY` for live assistant responses.
8. Install dependencies, apply `psql "$DATABASE_URL" -f migrations/001_portal_conversations.sql`, then run `npm run dev`.

## Security design
- Auth.js / NextAuth Google OAuth provider.
- Verified Google email required.
- Default deny: users are rejected unless on the email allowlist or explicit public sign-up is enabled.
- JWT-backed server session; protected workspace routes.
- Chat API checks server-side session and verifies conversation ownership.
- PostgreSQL conversation history is scoped to the authenticated user subject.
- Agent credentials remain server-side; browser never receives the orchestrator API key.
- Baseline browser security headers and HTTPS HSTS.
- No Google client secret or agent API key is exposed to the browser.

## Production gates
Set a strong AUTH_SECRET and HTTPS AUTH_URL; restrict Google OAuth audience and allowed email domains/users; configure managed PostgreSQL, tenant mapping/RBAC and audit events; implement rate limiting/WAF and CSRF/origin controls; add retention, export and deletion; test OAuth callback, session rotation, sign-out, account suspension and security headers. This scaffold is not a completed security certification.
