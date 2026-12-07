# Mobile & WhatsApp channel

This folder contains the AutonomaZ AI mobile and WhatsApp product blueprint. The Expo app lives in `apps/mobile`; the initial WhatsApp webhook/API gateway lives in `services/whatsapp-gateway`.

See [Product and Architecture Blueprint](PRODUCT-AND-ARCHITECTURE.md) for the target state, onboarding, security, API contracts and roadmap.

**Prototype status:** The mobile shell and channel gateway scaffold are committed. Live AI responses, speech transcription, WhatsApp credentials, webhook signature validation, durable webhook processing, authentication and persistence must be configured before production use. Never commit secrets.
