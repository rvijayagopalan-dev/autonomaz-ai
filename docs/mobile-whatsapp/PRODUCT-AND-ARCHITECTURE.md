# AutonomaZ AI Mobile + WhatsApp — Production Architecture

**Author:** Vijayagopalan Raveendran  
**Version:** 1.1 · 06 December 2026  
**Selected decisions:** Dedicated AutonomaZ WhatsApp Business number; voice messages plus native real-time voice.

## Product topology
One user identity, one conversation/context service and one governed AutonomaZ agent orchestration layer. Native mobile and WhatsApp are channel adapters, never separate assistant brains.

```mermaid
flowchart LR
  IOS[iOS App] --> BFF[Channel API / BFF]
  AND[Android App] --> BFF
  WA[AutonomaZ Business Number] <--> META[Meta WhatsApp Cloud API]
  META --> WH[Webhook Receiver]
  WH --> Q[Redis / BullMQ]
  Q --> WK[WhatsApp Worker]
  WK --> CONV[Conversation & Identity Service]
  BFF --> CONV
  CONV --> ORCH[AutonomaZ Agent Orchestrator]
  ORCH --> MEM[Memory / RAG / Knowledge Graph]
  ORCH --> TOOLS[EAIP Agent Mesh / Factory APIs]
  BFF --> RT[Realtime Session Broker]
  RT --> RTC[Realtime Speech Service via WebRTC]
  WK --> STT[Speech-to-Text]
  WK --> TTS[Text-to-Speech]
  CONV --> DB[(Conversation Store)]
  BFF --> SEC[OIDC / Tenant Policy / Audit]
```

## Channel decisions
- WhatsApp: one dedicated AutonomaZ Business phone number owned by the platform; Cloud API is the supported integration, not personal-account automation.
- Mobile: Expo / React Native, native WebRTC development build for full-duplex live voice.
- Voice messages: upload/record → transcription → common agent turn → text reply; optionally generate spoken audio replies in WhatsApp.
- Live voice: mobile requests a short-lived Realtime client secret from the authenticated backend; native WebRTC connects directly using the ephemeral credential. Main API key remains server-side.
- Conversation continuity: link WhatsApp identity to app identity through explicit OTP/verified challenge; do not auto-merge on matching phone numbers.

## Backend services
1. Channel API: authenticated chat, voice upload, ephemeral Realtime session, health/readiness.
2. Webhook receiver: raw-body HMAC SHA-256 validation using Meta app secret, webhook verification handshake, quick acknowledgement.
3. Durable worker: Redis/BullMQ retries, stable Meta message ID as job ID, bounded concurrency, retry/backoff and failure observability.
4. Speech adapters: OpenAI-compatible STT and TTS providers behind service interfaces.
5. Agent adapter: channel-neutral request with principal, tenant, conversation, channel and message metadata.
6. Identity: OIDC JWT validation through JWKS; tenant and subject claims required.
7. Conversation service: canonical thread/message IDs, channel mapping, consent and retention.

## Core API
- GET /health/live; GET /health/ready
- GET /webhooks/whatsapp — Meta verification
- POST /webhooks/whatsapp — signature-verified events, queue enqueue
- POST /v1/chat — authenticated text turn
- POST /v1/voice — authenticated voice message
- POST /v1/voice/realtime-session — authenticated short-lived Realtime client secret
- POST /v1/voice/speech — authenticated speech generation
- Production follow-on: GET /v1/conversations, GET /v1/conversations/{id}/messages, POST /v1/channels/whatsapp/link

## WhatsApp policy and operations
Respect opt-in and opt-out. Free-form replies are constrained by the customer-service window; outside it, use approved message templates for business-initiated communication. Implement consent records, template catalog, delivery/read/failure status events, per-user rate limits, suppression lists and human escalation. Do not send unsolicited outbound campaigns.

## Security baseline
- Validate Meta X-Hub-Signature-256 against raw request bytes with constant-time comparison.
- Queue jobs by provider message ID to suppress duplicate webhook delivery; retries are bounded and monitored.
- Verify JWT issuer, audience, signature and expiry via trusted JWKS; require tenant and subject claims; never enable development bypass in production.
- Secrets in Secret Manager; TLS everywhere; WAF and rate limits; no provider secrets in mobile bundle.
- Short-lived Realtime client secrets only; safety identifier derived from internal principal.
- Encrypt conversation and media data; retention/deletion controls; PII redaction; access audit; least-privilege service accounts.
- Explicit user consent for microphone, voice processing and channel linking. Provide clear recording state and immediate stop.
- Tool calls with external side effects require policy checks and user approval.

## GCP deployment target
- Cloud Run: stateless Channel API and webhook receiver.
- Memorystore for Redis: BullMQ queue (HA tier).
- Cloud Run worker or GKE worker pool: inbound event processing.
- Cloud SQL for PostgreSQL: principals, channel identities, conversations, messages, consent, delivery state.
- Cloud Storage: encrypted short-lived audio objects where required; lifecycle deletion.
- Secret Manager: Meta/OpenAI/agent credentials.
- External HTTPS Load Balancer + Cloud Armor; Cloud Logging, Trace, Monitoring and Error Reporting.
- Private egress, workload identity, per-service service accounts, VPC controls where appropriate.

## Delivery and release gates
1. Meta business verification, phone number registration, webhook configuration and template approval.
2. OIDC app login, secure token storage, account-linking challenge and tenant authorization tests.
3. Agent orchestrator adapter contract and conversation persistence.
4. Redis worker reliability, webhook replay/idempotency tests and DLQ runbook.
5. STT/TTS tests for WhatsApp audio formats and mobile recording formats.
6. iOS/Android native WebRTC development builds; network, Bluetooth, interruptions, background/foreground and call termination tests.
7. Privacy review, retention, opt-out, safety evaluation, load testing, disaster recovery and app-store review.

## Implementation status
Repository contains the channel gateway, raw-body Meta signature validation, queue worker, STT/TTS adapters, ephemeral Realtime secret endpoint, mobile live voice screen and setup docs. Still required before production: credentials, OIDC mobile login and account linking, actual AutonomaZ orchestrator endpoint, persistent shared conversation store, deployment infrastructure, app signing and end-to-end certification.
