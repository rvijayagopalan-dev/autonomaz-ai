# AutonomaZ AI Mobile & WhatsApp — Product and Architecture Blueprint

**Author:** Vijayagopalan Raveendran  
**Version:** 1.0 · **Date:** 06 December 2026

## 1. Product vision
A single conversational intelligence experience across native iOS, Android and WhatsApp. Users can move between channels while preserving identity, consent, conversation context and access policy.

## 2. Experience capabilities
- Text chat with streaming-ready assistant responses, conversation history and rich links.
- Voice capture, audio upload, speech-to-text, assistant response and optional text-to-speech playback.
- WhatsApp Business Platform channel for inbound/outbound text and audio messages.
- Shared conversations and memory across channels, subject to user identity linking and consent.
- Workspace-aware assistants: Personal, Research, Enterprise Architecture, AI Engineering, Business Operations and Factory Catalog.
- Agent handoff, human escalation, file and document context, citations and action approvals.
- Push notifications, accessibility, localization and privacy controls.

## 3. Target architecture
```mermaid
flowchart LR
  IOS[iOS App<br/>Expo React Native] --> API[API Gateway / BFF]
  AND[Android App<br/>Expo React Native] --> API
  WA[WhatsApp User] <--> META[WhatsApp Business Platform]
  META --> WH[Webhook Gateway]
  WH --> API
  API --> ID[Identity & Consent]
  API --> CONV[Conversation Service]
  CONV --> ORCH[AutonomaZ Agent Orchestrator]
  ORCH --> MEM[Enterprise Memory / Context]
  ORCH --> RAG[Knowledge & RAG]
  ORCH --> TOOLS[Agent Tools / Factory APIs]
  ORCH --> STT[Speech-to-Text]
  ORCH --> TTS[Text-to-Speech]
  CONV --> DB[(Conversation Store)]
  API --> OBS[Audit / Observability / Evaluation]
```

## 4. Channel integration pattern
WhatsApp is a business messaging channel, not an embedded WhatsApp UI. Register an AutonomaZ-owned WhatsApp Business Platform number, configure Cloud API and webhook subscriptions, and route inbound messages into the same conversation and agent services used by the mobile app. The mobile app can deep-link users into the official WhatsApp conversation using wa.me.

### WhatsApp onboarding
1. Create or select Meta Business Portfolio and Meta developer app.
2. Set up WhatsApp Business Account and dedicated business phone number.
3. Configure Cloud API, permanent system-user access token and phone-number ID.
4. Configure HTTPS webhook callback and verify token; subscribe to messages.
5. Implement webhook signature validation, idempotency, durable queue and retries.
6. Apply WhatsApp opt-in, template and 24-hour customer-service-window rules.
7. Test inbound/outbound text, audio media retrieval, delivery/read status and error handling.

## 5. Voice lifecycle
**Mobile:** microphone permission → local recording → secure upload → speech-to-text → shared conversation → agent response → text and optional generated audio.

**WhatsApp:** audio message webhook → retrieve media by media ID through Graph API → transcribe → shared conversation → agent response → send text or supported audio response.

Keep audio retention configurable; encrypt media at rest and delete raw recordings after the configured retention period. Do not log message bodies or audio URLs by default.

## 6. Shared identity and conversation model
- User: canonical AutonomaZ principal, verified phone and optional app identity.
- ChannelIdentity: provider, provider user ID, verified/linked state and consent timestamp.
- Conversation: tenant, user, workspace, title, channel-independent thread ID.
- Message: conversation ID, sender, content type, text/transcript, media reference, timestamps and delivery state.
- AgentRun: model/agent, tool trace, policy decision, evaluation and token/cost metadata.
- Consent: purpose, channel, scope, timestamp, source and revocation state.

Phone-number matching alone must not silently merge accounts. Require a verified account-linking flow.

## 7. API contract (initial)
- POST /v1/chat — authenticated mobile text turn.
- POST /v1/voice — authenticated audio upload.
- GET /v1/conversations — list user's authorized conversations.
- GET /v1/conversations/{id}/messages — paginated history.
- POST /webhooks/whatsapp — Meta webhook receiver.
- GET /webhooks/whatsapp — Meta verification handshake.
- POST /v1/channels/whatsapp/link — start verified channel linking.

All APIs require tenant/user authorization, rate limits, request validation and audit correlation IDs.

## 8. Security, privacy and governance
- OIDC/OAuth 2.1 + PKCE for mobile sign-in; short-lived access tokens and secure OS keychain/keystore storage.
- Tenant isolation and object-level authorization on every conversation and attachment.
- Store Meta tokens only in a secrets manager; never in app bundle or source control.
- Verify Meta webhook signatures against raw request bytes; use idempotency keys and replay protection.
- Encrypt data in transit and at rest; malware-scan uploaded files; restrict media URL access.
- Redact PII/secrets from telemetry; retention and deletion controls; export and consent management.
- Human approval for consequential actions; tool allowlists and policy enforcement.
- Abuse prevention, per-user quotas, content safety, incident response and audit trails.

## 9. Recommended implementation stack
- Mobile: Expo + React Native + TypeScript; Expo Audio for native audio capture/playback.
- Gateway: Node.js/TypeScript or FastAPI; API Gateway/WAF; durable queue for webhooks.
- Agent layer: existing AutonomaZ AI / EAIP orchestration and memory services.
- Data: PostgreSQL for identity/conversations, object storage for encrypted media, Redis for ephemeral state.
- Speech: pluggable STT/TTS provider; do not couple mobile clients to a single vendor.
- Platform: GCP-first deployment with Cloud Run/GKE, Secret Manager, Cloud SQL, Cloud Storage, Pub/Sub and Cloud Logging/Trace.

## 10. Delivery roadmap
1. Foundation: Expo app, design system, sign-in, text chat, conversation persistence.
2. Voice: record, upload, transcription, assistant response, playback.
3. WhatsApp: Meta onboarding, webhook verification, text send/receive, media pipeline.
4. Continuity: verified account linking, shared thread history, memory and channel handoff.
5. Enterprise: tenant workspaces, SSO, RBAC, admin console, audit, evaluations and production SRE.

## 11. Acceptance criteria
- Same user can use app and WhatsApp without losing authorized conversation context.
- Text messages are delivered once despite webhook retries.
- Voice input returns a transcript and assistant response with clear error states.
- No secrets are embedded in mobile builds.
- Consent, deletion, retention, audit and tenant isolation are testable.
- App builds and runs on current supported iOS and Android versions.
