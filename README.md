# AutonomaZ AI

AutonomaZ is an enterprise AI factory platform concept for turning enterprise knowledge, research and workflows into governed autonomous capabilities.

## Website demo

Open [`demo/autonomaz-website.html`](demo/autonomaz-website.html) in a browser. The standalone responsive demo includes:

- Public website: solutions, factory portfolio, case studies, guides and demos
- Client workspace: overview, factory catalog, instances, activity and workspace settings
- Provisioning request flow: select a factory blueprint, environment, region, access profile and data classification

## Important prototype note

The client workspace uses illustrative tenant data. Sign-in is not implemented and provisioning is simulated in the browser. No cloud infrastructure is created. Production use requires a secured backend, SSO/OIDC or SAML, MFA, tenant isolation, authorization, approvals, audited provisioning APIs and secrets management.

## Run locally

No build step or external dependencies are required. Open the HTML file directly in a modern browser, or serve the repository with any static web server.

## Product direction

The intended platform includes a public digital experience, multi-tenant client control plane, factory blueprint registry, provisioning orchestrator, isolated factory execution environments, governance and AgentOps.

## Enterprise One product blueprint

The ForceMax Enterprise One product specification and implementation blueprint is available at [`docs/enterprise-one/PRODUCT-SPECIFICATION-AND-IMPLEMENTATION-BLUEPRINT-v1.0.md`](docs/enterprise-one/PRODUCT-SPECIFICATION-AND-IMPLEMENTATION-BLUEPRINT-v1.0.md). It defines the product vision, capability model, workspaces, target architecture, domain model, data and API contracts, factory and agent execution, security, GCP-first deployment, roadmap, backlog and acceptance criteria.


## Mobile & WhatsApp conversational app

The cross-platform AutonomaZ AI mobile foundation (Expo / React Native for iOS and Android), voice chat scaffold, WhatsApp Business Platform gateway and product architecture are available here:

- [Mobile app](apps/mobile/)
- [WhatsApp gateway](services/whatsapp-gateway/)
- [Product and architecture blueprint](docs/mobile-whatsapp/PRODUCT-AND-ARCHITECTURE.md)
- [Quickstart](docs/mobile-whatsapp/QUICKSTART.md)

The current implementation is a starter scaffold, not a production-connected release. Configure the Meta WhatsApp Business Platform, secure backend, AI orchestration endpoint, identity, persistence and speech providers before production deployment.


## Mobile and WhatsApp conversational platform

- [iOS / Android Expo app](apps/mobile/)
- [WhatsApp channel gateway and worker](services/whatsapp-gateway/)
- [Production architecture and quickstart](docs/mobile-whatsapp/)

Selected implementation: dedicated AutonomaZ WhatsApp Business number; WhatsApp voice messages with transcription and optional spoken replies; native mobile real-time voice via WebRTC and short-lived Realtime credentials. Provider setup, OIDC mobile login/account linking, shared conversation persistence and production deployment remain release gates.
