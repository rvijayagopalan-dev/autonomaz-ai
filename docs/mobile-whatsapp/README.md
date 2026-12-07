# Mobile & WhatsApp channel

Cross-platform Expo / React Native app and Meta WhatsApp Business Cloud API integration.

## Components
- `apps/mobile`: iOS and Android application. Chat, audio message capture and a native WebRTC live voice screen.
- `services/whatsapp-gateway`: API gateway, Meta webhook signature validation, BullMQ inbound queue/worker, speech-to-text, text-to-speech and ephemeral Realtime session endpoint.
- `docs/mobile-whatsapp/PRODUCT-AND-ARCHITECTURE.md`: architecture and product blueprint.
- `docs/mobile-whatsapp/QUICKSTART.md`: local setup.

## Required production services
- Meta Business Portfolio, WhatsApp Business Account, dedicated AutonomaZ phone number, Meta app and system-user token.
- Redis for durable webhook processing.
- OIDC identity provider exposing JWKS; set AUTH_JWKS_URL, AUTH_ISSUER and AUTH_AUDIENCE.
- OpenAI API key for transcription, speech synthesis and Realtime ephemeral client secrets.
- AutonomaZ agent orchestrator endpoint and service credential.
- HTTPS public webhook URL and secrets manager.

## Local development
Copy `.env.example` to `.env`, run Redis, set `DEV_AUTH_BYPASS=true` only in non-production, then run `npm install`, `npm run dev` and `npm run worker` in separate terminals.

The mobile app needs an Expo development build (not Expo Go) for native WebRTC. Set `EXPO_PUBLIC_API_URL` and, only for local testing, `EXPO_PUBLIC_DEV_BEARER_TOKEN` if your local auth adapter requires it.

## Production hardening gates
Configure real OIDC login/token storage in the mobile app; tenant-aware conversation persistence and verified WhatsApp account linking; consent and opt-out; queue retention and dead-letter operations; rate limits/WAF; webhook replay monitoring; media retention/deletion; App Store privacy disclosures; observability and incident response. The current repository is an implementation foundation and requires provider credentials, deployment and end-to-end certification before production launch.
