import express from "express";
import cors from "cors";
import multer from "multer";
import crypto from "node:crypto";
import { Queue } from "bullmq";
import Redis from "ioredis";
import { createRemoteJWKSet, jwtVerify } from "jose";
import "dotenv/config";

const app = express();
const redis = new Redis(process.env.REDIS_URL ?? "redis://127.0.0.1:6379", { maxRetriesPerRequest: null });
const inboundQueue = new Queue("whatsapp-inbound", { connection: redis });
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 20 * 1024 * 1024 } });
const graphVersion = process.env.META_GRAPH_API_VERSION ?? "v24.0";
const graph = `https://graph.facebook.com/${graphVersion}`;
const jwks = process.env.AUTH_JWKS_URL ? createRemoteJWKSet(new URL(process.env.AUTH_JWKS_URL)) : null;

app.disable("x-powered-by");
app.use(cors({ origin: (process.env.CORS_ORIGINS ?? "").split(",").filter(Boolean), credentials: false }));
// JSON parsing is mounted after the raw-body WhatsApp webhook route so signature verification sees exact bytes.

function requireAuth(req, res, next) {
  if (process.env.NODE_ENV !== "production" && process.env.DEV_AUTH_BYPASS === "true") {
    req.auth = { sub: "local-development-user", tenant_id: "local-development" }; return next();
  }
  if (!jwks || !process.env.AUTH_ISSUER || !process.env.AUTH_AUDIENCE) return res.status(503).json({ error: "identity_provider_not_configured" });
  const token = (req.headers.authorization ?? "").replace(/^Bearer\s+/i, "");
  if (!token) return res.status(401).json({ error: "missing_bearer_token" });
  jwtVerify(token, jwks, { issuer: process.env.AUTH_ISSUER, audience: process.env.AUTH_AUDIENCE })
    .then(({ payload }) => {
      if (!payload.sub || !payload.tenant_id) return res.status(403).json({ error: "required_identity_claims_missing" });
      req.auth = payload; next();
    })
    .catch(() => res.status(401).json({ error: "invalid_access_token" }));
}
function safeEqual(a, b) {
  const aa = Buffer.from(a ?? ""), bb = Buffer.from(b ?? "");
  return aa.length === bb.length && crypto.timingSafeEqual(aa, bb);
}
function verifyMetaSignature(rawBody, signature) {
  if (!process.env.META_APP_SECRET || !signature?.startsWith("sha256=")) return false;
  const expected = "sha256=" + crypto.createHmac("sha256", process.env.META_APP_SECRET).update(rawBody).digest("hex");
  return safeEqual(expected, signature);
}

app.get("/health/live", (_req, res) => res.json({ status: "ok" }));
app.get("/health/ready", async (_req, res) => {
  try { await redis.ping(); res.json({ status: "ready", queue: "connected" }); }
  catch { res.status(503).json({ status: "not_ready" }); }
});
app.get("/webhooks/whatsapp", (req, res) => {
  const valid = Boolean(process.env.META_VERIFY_TOKEN) && req.query["hub.mode"] === "subscribe" && safeEqual(String(req.query["hub.verify_token"] ?? ""), process.env.META_VERIFY_TOKEN);
  return valid ? res.status(200).send(String(req.query["hub.challenge"] ?? "")) : res.sendStatus(403);
});

// Raw bytes are required for Meta's X-Hub-Signature-256 HMAC validation.
app.post("/webhooks/whatsapp", express.raw({ type: "application/json", limit: "2mb" }), async (req, res) => {
  if (!verifyMetaSignature(req.body, req.headers["x-hub-signature-256"])) return res.sendStatus(401);
  let payload;
  try { payload = JSON.parse(req.body.toString("utf8")); } catch { return res.sendStatus(400); }
  try {
    for (const entry of payload.entry ?? []) for (const change of entry.changes ?? []) {
      for (const message of change.value?.messages ?? []) {
        // Meta message IDs are stable; BullMQ jobId makes webhook retries idempotent.
        await inboundQueue.add("process-message", { message, metadata: change.value.metadata }, {
          jobId: message.id, attempts: 8, backoff: { type: "exponential", delay: 1500 },
          removeOnComplete: { age: 86400, count: 10000 }, removeOnFail: { age: 604800 }
        });
      }
    }
    return res.sendStatus(200);
  } catch (error) { console.error("webhook enqueue failed", error.message); return res.sendStatus(503); }
});

app.use(express.json({ limit: "1mb" }));

app.post("/v1/chat", requireAuth, async (req, res) => {
  const message = String(req.body?.message ?? "").trim();
  if (!message || message.length > 12000) return res.status(400).json({ error: "invalid_message" });
  try {
    const result = await askAutonomaZ({ userId: req.auth.sub, tenantId: req.auth.tenant_id, conversationId: req.body.conversationId, channel: "mobile", message });
    res.json(result);
  } catch (error) { console.error("agent request failed", error.message); res.status(502).json({ error: "assistant_unavailable" }); }
});

app.post("/v1/voice", requireAuth, upload.single("audio"), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "audio_required" });
  try {
    const transcript = await transcribe(req.file.buffer, req.file.originalname || "voice.m4a", req.file.mimetype || "audio/mp4");
    const result = await askAutonomaZ({ userId: req.auth.sub, tenantId: req.auth.tenant_id, conversationId: req.body.conversationId, channel: "mobile", message: transcript });
    res.json({ transcript, ...result });
  } catch (error) { console.error("voice turn failed", error.message); res.status(502).json({ error: "voice_processing_failed" }); }
});

// Short-lived Realtime client credentials. The long-lived API key never leaves this service.
app.post("/v1/voice/realtime-session", requireAuth, async (req, res) => {
  if (!process.env.OPENAI_API_KEY) return res.status(503).json({ error: "realtime_voice_not_configured" });
  try {
    const response = await fetch("https://api.openai.com/v1/realtime/client_secrets", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, "Content-Type": "application/json",
        "OpenAI-Safety-Identifier": crypto.createHash("sha256").update(String(req.auth.sub)).digest("hex").slice(0, 64) },
      body: JSON.stringify({
        expires_after: { anchor: "created_at", seconds: 600 },
        session: { type: "realtime", model: process.env.REALTIME_MODEL ?? "gpt-realtime-2.1",
          instructions: process.env.REALTIME_INSTRUCTIONS ?? "You are AutonomaZ AI, a concise, capable personal and enterprise intelligence assistant. Be helpful, accurate and ask before consequential actions.",
          audio: { output: { voice: process.env.REALTIME_VOICE ?? "marin" }, input: { turn_detection: { type: "server_vad" } } } }
      })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error?.message ?? "Realtime token request failed");
    res.json({ value: data.value, expires_at: data.expires_at, session: data.session });
  } catch (error) { console.error("realtime session failed", error.message); res.status(502).json({ error: "realtime_session_unavailable" }); }
});

app.post("/v1/voice/speech", requireAuth, async (req, res) => {
  const text = String(req.body?.text ?? "").trim();
  if (!text || text.length > 4000) return res.status(400).json({ error: "invalid_text" });
  try {
    const audio = await synthesize(text);
    res.set("Content-Type", "audio/mpeg").set("Cache-Control", "no-store").send(audio);
  } catch (error) { console.error("speech synthesis failed", error.message); res.status(502).json({ error: "speech_synthesis_failed" }); }
});

async function askAutonomaZ(payload) {
  if (!process.env.AUTONOMAZ_AI_URL) throw new Error("AUTONOMAZ_AI_URL is required");
  const response = await fetch(process.env.AUTONOMAZ_AI_URL, {
    method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.AUTONOMAZ_AI_API_KEY ?? ""}` },
    body: JSON.stringify(payload), signal: AbortSignal.timeout(60000)
  });
  if (!response.ok) throw new Error(`Agent orchestrator returned ${response.status}`);
  const data = await response.json();
  return { reply: data.reply ?? data.output_text ?? "I’m here. What would you like to explore?", conversationId: data.conversationId ?? payload.conversationId ?? null };
}
async function transcribe(buffer, filename, mimeType) {
  if (!process.env.OPENAI_API_KEY) throw new Error("OPENAI_API_KEY is required for transcription");
  const form = new FormData();
  form.append("file", new Blob([buffer], { type: mimeType }), filename);
  form.append("model", process.env.STT_MODEL ?? "gpt-4o-mini-transcribe");
  const response = await fetch("https://api.openai.com/v1/audio/transcriptions", { method: "POST", headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` }, body: form });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error?.message ?? "Transcription failed");
  return data.text;
}
async function synthesize(text) {
  if (!process.env.OPENAI_API_KEY) throw new Error("OPENAI_API_KEY is required for speech synthesis");
  const response = await fetch("https://api.openai.com/v1/audio/speech", {
    method: "POST", headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: process.env.TTS_MODEL ?? "gpt-4o-mini-tts", voice: process.env.TTS_VOICE ?? "marin", input: text, format: "mp3" })
  });
  if (!response.ok) throw new Error("TTS provider request failed");
  return Buffer.from(await response.arrayBuffer());
}
async function graphRequest(path, options = {}) {
  const response = await fetch(`${graph}/${path}`, { ...options, headers: { Authorization: `Bearer ${process.env.META_ACCESS_TOKEN}`, ...(options.headers ?? {}) } });
  if (!response.ok) throw new Error(`Meta Graph API ${response.status}: ${(await response.text()).slice(0, 500)}`);
  return response;
}
async function getWhatsAppMedia(mediaId) {
  const meta = await graphRequest(mediaId);
  const info = await meta.json();
  const media = await fetch(info.url, { headers: { Authorization: `Bearer ${process.env.META_ACCESS_TOKEN}` } });
  if (!media.ok) throw new Error("WhatsApp media download failed");
  return { buffer: Buffer.from(await media.arrayBuffer()), mimeType: media.headers.get("content-type") ?? info.mime_type ?? "audio/ogg", filename: `whatsapp-${mediaId}.ogg` };
}
async function sendWhatsAppText(to, body) {
  await graphRequest(`${process.env.META_PHONE_NUMBER_ID}/messages`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messaging_product: "whatsapp", to, type: "text", text: { preview_url: false, body } }) });
}
async function sendWhatsAppAudio(to, audioBuffer) {
  const form = new FormData();
  form.append("messaging_product", "whatsapp");
  form.append("file", new Blob([audioBuffer], { type: "audio/mpeg" }), "autonomaz-reply.mp3");
  const uploaded = await graphRequest(`${process.env.META_PHONE_NUMBER_ID}/media`, { method: "POST", body: form });
  const media = await uploaded.json();
  await graphRequest(`${process.env.META_PHONE_NUMBER_ID}/messages`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messaging_product: "whatsapp", to, type: "audio", audio: { id: media.id } }) });
}

const port = Number(process.env.PORT ?? 4000);
app.listen(port, () => console.log(`AutonomaZ channel API listening on ${port}`));
