# Quickstart

## Mobile app
1. Install Node.js LTS and a compatible Expo toolchain.
2. From `apps/mobile`: `npm install`.
3. Set `EXPO_PUBLIC_API_URL` to the reachable gateway URL.
4. Set `EXPO_PUBLIC_WHATSAPP_NUMBER` to the international-format business number without plus sign or spaces.
5. Run `npx expo start`, then open in Expo Go or a development build.

## Gateway
1. From `services/whatsapp-gateway`: `npm install`.
2. Copy `.env.example` to `.env` and configure secrets locally.
3. Run `npm run dev`.
4. Expose HTTPS endpoint `/webhooks/whatsapp` and configure it in Meta developer console.

## Important
The included gateway intentionally leaves transcription adapters unconfigured and documents webhook signature validation as a production requirement. Add raw-body signature verification, durable queueing, database persistence, user authentication, rate limits and provider adapters before exposing it to real users. The mobile app's demo fallback is not a live AI integration.
