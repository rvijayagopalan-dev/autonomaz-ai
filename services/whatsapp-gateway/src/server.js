import express from "express";
import cors from "cors";
import multer from "multer";
import "dotenv/config";

const app = express();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 20 * 1024 * 1024 } });
app.use(cors());
app.use(express.json());

app.get("/health", (_req, res) => res.json({ status: "ok", service: "autonomaz-whatsapp-gateway" }));

// Meta webhook verification handshake.
app.get("/webhooks/whatsapp", (req, res) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];
  if (mode === "subscribe" && token && token === process.env.META_VERIFY_TOKEN) return res.status(200).send(challenge);
  return res.sendStatus(403);
});

// Production: validate X-Hub-Signature-256 against the raw request body before processing.
app.post("/webhooks/whatsapp", async (req, res) => {
  res.sendStatus(200); // Acknowledge quickly; enqueue processing in a durable worker in production.
  try {
    const entries = req.body?.entry ?? [];
    for (const entry of entries) for (const change of entry.changes ?? []) {
      const value = change.value ?? {};
      for (const message of value.messages ?? []) {
        const from = message.from;
        let input = "";
        if (message.type === "text") input = message.text?.body ?? "";
        else if (message.type === "audio") input = await transcribeWhatsAppAudio(message.audio?.id);
        else continue;
        const answer = await askAutonomaZ({ userId: from, channel: "whatsapp", message: input });
        await sendWhatsAppText(from, answer);
      }
    }
  } catch (error) { console.error("WhatsApp webhook processing failed", error); }
});

app.post("/v1/chat", async (req, res) => {
  try {
    const reply = await askAutonomaZ({ userId: req.body.userId ?? "mobile-demo-user", channel: "mobile", message: req.body.message });
    res.json({ reply });
  } catch { res.status(502).json({ error: "assistant_unavailable" }); }
});

app.post("/v1/voice", upload.single("audio"), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "audio_required" });
  try {
    // Plug in your speech service (e.g. OpenAI transcription) and pass the transcript to the shared agent orchestrator.
    const transcript = await transcribeUploadedAudio(req.file);
    const reply = await askAutonomaZ({ userId: req.body.userId ?? "mobile-demo-user", channel: "mobile", message: transcript });
    res.json({ transcript, reply });
  } catch { res.status(501).json({ error: "voice_provider_not_configured" }); }
});

async function askAutonomaZ(payload) {
  if (!process.env.AUTONOMAZ_AI_URL) return "AutonomaZ AI backend is not configured yet.";
  const response = await fetch(process.env.AUTONOMAZ_AI_URL, {
    method: "POST", headers: { "Content-Type": "application/json", "Authorization": `Bearer ${process.env.AUTONOMAZ_AI_API_KEY ?? ""}` },
    body: JSON.stringify(payload)
  });
  if (!response.ok) throw new Error(`AI orchestrator returned ${response.status}`);
  const data = await response.json();
  return data.reply ?? data.output_text ?? "I’m here. What would you like to explore?";
}
async function sendWhatsAppText(to, body) {
  const url = `https://graph.facebook.com/${process.env.META_GRAPH_API_VERSION}/${process.env.META_PHONE_NUMBER_ID}/messages`;
  const response = await fetch(url, { method: "POST", headers: { Authorization: `Bearer ${process.env.META_ACCESS_TOKEN}`, "Content-Type": "application/json" }, body: JSON.stringify({ messaging_product: "whatsapp", recipient_type: "individual", to, type: "text", text: { preview_url: false, body } }) });
  if (!response.ok) throw new Error(`WhatsApp send failed: ${response.status}`);
}
async function transcribeWhatsAppAudio(_mediaId) {
  // Fetch media metadata and bytes via Graph API, then transcribe with your configured speech provider.
  throw new Error("WhatsApp audio transcription provider is not configured");
}
async function transcribeUploadedAudio(_file) {
  throw new Error("Mobile audio transcription provider is not configured");
}
const port = Number(process.env.PORT ?? 4000);
app.listen(port, () => console.log(`AutonomaZ gateway listening on ${port}`));