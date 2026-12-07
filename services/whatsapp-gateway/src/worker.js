import { Worker } from "bullmq";
import Redis from "ioredis";
import "dotenv/config";
const redis = new Redis(process.env.REDIS_URL ?? "redis://127.0.0.1:6379", { maxRetriesPerRequest: null });
const graphVersion = process.env.META_GRAPH_API_VERSION ?? "v24.0";
const graph = `https://graph.facebook.com/${graphVersion}`;
async function graphRequest(path, options = {}) {
  const response = await fetch(`${graph}/${path}`, { ...options, headers: { Authorization: `Bearer ${process.env.META_ACCESS_TOKEN}`, ...(options.headers ?? {}) } });
  if (!response.ok) throw new Error(`Meta Graph API ${response.status}: ${(await response.text()).slice(0, 300)}`);
  return response;
}
async function transcribeAudio(mediaId) {
  const info = await (await graphRequest(mediaId)).json();
  const media = await fetch(info.url, { headers: { Authorization: `Bearer ${process.env.META_ACCESS_TOKEN}` } });
  if (!media.ok) throw new Error("WhatsApp audio download failed");
  const form = new FormData();
  form.append("file", new Blob([Buffer.from(await media.arrayBuffer())], { type: info.mime_type ?? "audio/ogg" }), `whatsapp-${mediaId}.ogg`);
  form.append("model", process.env.STT_MODEL ?? "gpt-4o-mini-transcribe");
  const response = await fetch("https://api.openai.com/v1/audio/transcriptions", { method: "POST", headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` }, body: form });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error?.message ?? "Transcription failed");
  return data.text;
}
async function agentTurn(payload) {
  const response = await fetch(process.env.AUTONOMAZ_AI_URL, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.AUTONOMAZ_AI_API_KEY ?? ""}` }, body: JSON.stringify(payload), signal: AbortSignal.timeout(60000) });
  if (!response.ok) throw new Error(`AutonomaZ orchestrator returned ${response.status}`);
  const data = await response.json();
  return data.reply ?? data.output_text ?? "I’m here. What would you like to explore?";
}
async function sendText(to, text) {
  await graphRequest(`${process.env.META_PHONE_NUMBER_ID}/messages`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messaging_product: "whatsapp", to, type: "text", text: { preview_url: false, body: text } }) });
}
async function sendVoice(to, text) {
  const audio = await fetch("https://api.openai.com/v1/audio/speech", { method: "POST", headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, "Content-Type": "application/json" }, body: JSON.stringify({ model: process.env.TTS_MODEL ?? "gpt-4o-mini-tts", voice: process.env.TTS_VOICE ?? "marin", input: text, format: "mp3" }) });
  if (!audio.ok) throw new Error("TTS generation failed");
  const form = new FormData();
  form.append("messaging_product", "whatsapp");
  form.append("file", new Blob([await audio.arrayBuffer()], { type: "audio/mpeg" }), "autonomaz.mp3");
  const media = await (await graphRequest(`${process.env.META_PHONE_NUMBER_ID}/media`, { method: "POST", body: form })).json();
  await graphRequest(`${process.env.META_PHONE_NUMBER_ID}/messages`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messaging_product: "whatsapp", to, type: "audio", audio: { id: media.id } }) });
}
const worker = new Worker("whatsapp-inbound", async job => {
  const { message } = job.data;
  const from = message.from;
  let text;
  let voiceIn = false;
  if (message.type === "text") text = message.text?.body ?? "";
  else if (message.type === "audio") { text = await transcribeAudio(message.audio.id); voiceIn = true; }
  else return;
  if (!text.trim()) return;
  const reply = await agentTurn({ userId: `wa:${from}`, channel: "whatsapp", message: text, providerMessageId: message.id });
  if (voiceIn && process.env.WHATSAPP_VOICE_REPLIES === "true") await sendVoice(from, reply);
  else await sendText(from, reply);
}, { connection: redis, concurrency: Number(process.env.WORKER_CONCURRENCY ?? 10) });
worker.on("failed", (job, err) => console.error("WhatsApp job failed", job?.id, err.message));
console.log("AutonomaZ WhatsApp worker started");
