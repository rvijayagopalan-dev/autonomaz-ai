# AutonomaZ AI Portal — Security and Deployment Architecture

**Author:** Vijayagopalan Raveendran  
**Version:** 1.0

## Scope
Next.js App Router web portal: public landing page, Google sign-in, authenticated workspace, dashboard, chat and PostgreSQL conversation history.

## Request and trust boundaries
1. Public browser accesses landing page and sign-in route.
2. Auth.js redirects to Google OAuth; callback validates provider identity and verified email.
3. Application allowlist is evaluated server-side. With no allowlist, access is denied unless an operator explicitly sets ALLOW_ANY_GOOGLE_USER=true.
4. Auth.js issues an HTTP-only, secure-in-production session cookie. Protected workspace routes require a valid session.
5. Chat API validates the session and associates all database operations with the authenticated subject.
6. Agent service credential is held only in server environment/secret manager; browser never receives it.

## Logical architecture
```mermaid
flowchart LR
 Browser[Browser] --> Next[Next.js Portal]
 Next --> Auth[Auth.js / Google OAuth]
 Auth --> Google[Google Identity]
 Next --> Guard[Session & Access Guard]
 Guard --> UI[Dashboard / Chat UI]
 UI --> API[Server Chat API]
 API --> DB[(PostgreSQL)]
 API --> Agent[AutonomaZ Agent Orchestrator]
 Next --> Obs[Audit / Logs / Monitoring]
```

## Google OAuth configuration
- Create a Google OAuth 2.0 Web application client.
- Register callback URI: `https://PORTAL_HOST/api/auth/callback/google`.
- Configure AUTH_GOOGLE_ID, AUTH_GOOGLE_SECRET, AUTH_SECRET and AUTH_URL.
- Set GOOGLE_ALLOWED_EMAILS to the initial authorized user list; this is the recommended private beta policy.
- ALLOW_ANY_GOOGLE_USER defaults to false. Only enable public sign-up intentionally, after tenant provisioning and abuse controls are ready.
- Validate OAuth consent screen, authorized domains, production redirect URI and account recovery behavior.

## Data isolation
Conversation and message queries scope to authenticated Auth.js subject. A conversation ID supplied by a browser is never trusted by itself; ownership is checked against the authenticated subject before read/write. Database migration creates conversation/message tables and owner indexes.

## Production controls still required
- Provision managed PostgreSQL with TLS, private networking, backups, PITR and least-privilege DB role.
- Apply migrations via a controlled deployment job.
- Use managed secret storage; rotate Google client secret, AUTH_SECRET and agent service credential.
- Add tenant membership mapping, organization/domain policy and RBAC before multi-tenant enterprise use.
- Add rate limiting at edge and API, WAF/bot controls, quotas, abuse detection and request size limits.
- Add audit events for sign-in, denied access, conversation access, admin changes and agent tool actions.
- Add explicit CSRF/origin policy for state-changing routes, session revocation, sign-out everywhere and account disablement.
- Add data retention, export/deletion and privacy disclosures.
- Add CSP with nonce strategy, dependency scanning, SAST, DAST, penetration test and incident runbooks.
- Ensure agent orchestrator enforces user/tenant identity, tool authorization and human approval for consequential actions.

## Environment variables
See `apps/portal/.env.example`. Never prefix server secrets with `NEXT_PUBLIC_`. Only public OAuth client ID/issuer values may be exposed if needed; the Google client secret, AUTH_SECRET and agent API key must remain server-side.

## Run
1. Configure env values.
2. Install dependencies in apps/portal.
3. Apply `migrations/001_portal_conversations.sql` to PostgreSQL.
4. Run `npm run dev`; validate sign-in, allowlist deny/allow, protected route redirects, chat ownership and sign-out.
5. Build and deploy behind HTTPS with secrets injected from a managed secret store.

## Current limitations
This repository foundation does not yet include a deployed identity tenant, provisioned DB, production rate limiter, tenant RBAC, full audit pipeline, security certification or connected AutonomaZ orchestrator. Dashboard factory counts and capability cards are catalog presentation, not live service telemetry.
