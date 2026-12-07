# Quickstart

## Gateway
1. Provision Redis 7+.
2. Copy `.env.example` to `.env`; configure Meta app secret, WhatsApp system-user token, phone-number ID, OpenAI API key and AutonomaZ orchestrator URL.
3. Set `DEV_AUTH_BYPASS=true` only locally. Production requires OIDC JWKS, issuer and audience.
4. Run `npm install`, then `npm run dev` and `npm run worker` in separate terminals.
5. Expose `/webhooks/whatsapp` via HTTPS and configure the Meta webhook verification token; subscribe to the WhatsApp `messages` field.

## Mobile
1. Set `EXPO_PUBLIC_API_URL` to the gateway URL.
2. Install dependencies in `apps/mobile`.
3. Build a native development client; WebRTC requires native modules and does not run in Expo Go.
4. Run `npx expo start --dev-client`.
5. Complete OIDC login integration before production; never embed service API keys in the app.

## Voice modes
- Voice messages: record/upload in mobile; WhatsApp audio media is downloaded and transcribed by the worker. Optional WhatsApp spoken responses use `WHATSAPP_VOICE_REPLIES=true`.
- Live voice: mobile obtains a short-lived Realtime client secret from the authenticated gateway and connects through native WebRTC. The server API key is never sent to the app.

## Meta setup
Use a dedicated AutonomaZ Business number. Configure HTTPS webhook, verify token, app secret and system-user token. Test opt-in, the 24-hour customer-service window, approved templates for business-initiated messages, delivery status, media types and opt-out handling before launch.
