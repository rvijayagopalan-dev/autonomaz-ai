import { NextResponse } from "next/server";
import { auth } from "@/auth";
export const runtime = "nodejs";
export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await request.json().catch(() => null);
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  if (!message || message.length > 12000) return NextResponse.json({ error: "invalid_message" }, { status: 400 });
  if (!process.env.AUTONOMAZ_AI_URL || !process.env.AUTONOMAZ_AI_API_KEY) return NextResponse.json({ error: "AutonomaZ agent service is not configured yet. Connect the orchestration endpoint to enable live responses." }, { status: 503 });
  try {
    const response = await fetch(process.env.AUTONOMAZ_AI_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.AUTONOMAZ_AI_API_KEY}` },
      body: JSON.stringify({ userId: session.user.id, email: session.user.email, channel: "web", message }),
      cache: "no-store", signal: AbortSignal.timeout(60000)
    });
    if (!response.ok) return NextResponse.json({ error: "AI service request failed" }, { status: 502 });
    const data = await response.json();
    return NextResponse.json({ reply: data.reply ?? data.output_text ?? "I’m ready to help." });
  } catch { return NextResponse.json({ error: "Unable to reach the AutonomaZ AI service" }, { status: 502 }); }
}