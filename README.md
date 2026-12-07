# AutonomaZ AI

AutonomaZ is an enterprise AI intelligence platform for turning knowledge, research and workflows into governed autonomous capabilities.

## Experiences

### Interactive portal demo
Open [demo/portal/index.html](demo/portal/index.html) in a browser for the standalone secure-portal concept: public landing page, simulated Google sign-in, client dashboard, AI chat, factory catalog, knowledge hub, governance center, activity and settings. No build tools or backend are required.

### Public website and client workspace demo
Open [demo/autonomaz-website.html](demo/autonomaz-website.html) in a browser. This standalone concept includes the public website, client workspace and simulated factory provisioning flow.

### Secure web portal
The Next.js application in [apps/portal](apps/portal) provides:
- Premium public landing page
- Google OAuth sign-in using Auth.js / PKCE-compatible OAuth flow
- Verified-email allowlist with deny-by-default access
- Protected personal workspace dashboard
- Conversational AI chat UI and recent conversation history
- PostgreSQL-backed user-scoped chat persistence
- Server-side connection to the AutonomaZ agent orchestrator

See [Portal README](apps/portal/README.md) and [Portal security architecture](docs/portal/SECURITY-AND-DEPLOYMENT.md).

### iOS / Android and WhatsApp
- [Expo mobile application](apps/mobile)
- [WhatsApp Business gateway and worker](services/whatsapp-gateway)
- [Mobile and WhatsApp architecture](docs/mobile-whatsapp/PRODUCT-AND-ARCHITECTURE.md)

## Important implementation status

The HTML portal is a front-end concept with simulated authentication and illustrative chat responses. It does not connect to Google OAuth, a database, or the AutonomaZ agent runtime. The Next.js web portal is a committed implementation foundation, not a deployed or security-certified production service. Google OAuth credentials, allowed-email policy, PostgreSQL, AutonomaZ agent endpoint, deployment secrets, rate limiting, tenant authorization and production security validation must be configured before external launch.

## Local portal setup

See [apps/portal/README.md](apps/portal/README.md). In brief: configure Google OAuth credentials and the email allowlist, PostgreSQL, Auth secret and AutonomaZ agent endpoint; install dependencies; run the SQL migration; start Next.js.

## Product direction

The platform roadmap includes a multi-tenant client control plane, factory blueprint registry, provisioning orchestration, enterprise knowledge, governed agent execution, AgentOps, observability and cross-channel conversational continuity.
