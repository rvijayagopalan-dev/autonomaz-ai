import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  try {
    const url = new URL(request.url);
    const conversationId = url.searchParams.get("conversationId");
    if (conversationId) {
      const result = await db().query(
        "SELECT id, role, content, created_at FROM portal_message WHERE conversation_id=$1 AND user_id=$2 ORDER BY created_at ASC LIMIT 500",
        [conversationId, session.user.id]
      );
      return NextResponse.json({ messages: result.rows });
    }
    const result = await db().query(
      "SELECT id, title, created_at, updated_at FROM portal_conversation WHERE user_id=$1 ORDER BY updated_at DESC LIMIT 30",
      [session.user.id]
    );
    return NextResponse.json({ conversations: result.rows });
  } catch (error) {
    console.error("conversation history unavailable", error);
    return NextResponse.json({ error: "conversation_store_unavailable" }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await request.json().catch(() => null);
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  if (!message || message.length > 12000) return NextResponse.json({ error: "invalid_message" }, { status: 400 });
  if (!process.env.AUTONOMAZ_AI_URL || !process.env.AUTONOMAZ_AI_API_KEY) {
    return NextResponse.json({ error: "AutonomaZ agent service is not configured yet." }, { status: 503 });
  }
  if (!process.env.DATABASE_URL) return NextResponse.json({ error: "Portal database is not configured." }, { status: 503 });
  const client = await db().connect().catch(() => null);
  if (!client) return NextResponse.json({ error: "Portal database is unavailable." }, { status: 503 });
  let conversationId: string | null = null;
  try {
    await client.query("BEGIN");
    conversationId = typeof body.conversationId === "string" ? body.conversationId : null;
    if (conversationId) {
      const owned = await client.query(
        "SELECT id FROM portal_conversation WHERE id=$1 AND user_id=$2 FOR UPDATE",
        [conversationId, session.user.id]
      );
      if (!owned.rowCount) {
        await client.query("ROLLBACK");
        return NextResponse.json({ error: "conversation_not_found" }, { status: 404 });
      }
    } else {
      const created = await client.query(
        "INSERT INTO portal_conversation(user_id,title) VALUES($1,$2) RETURNING id",
        [session.user.id, message.slice(0, 90)]
      );
      conversationId = created.rows[0].id;
    }
    await client.query(
      "INSERT INTO portal_message(conversation_id,user_id,role,content) VALUES($1,$2,'user',$3)",
      [conversationId, session.user.id, message]
    );
    await client.query(
      "UPDATE portal_conversation SET updated_at=now() WHERE id=$1 AND user_id=$2",
      [conversationId, session.user.id]
    );
    await client.query("COMMIT");

    const response = await fetch(process.env.AUTONOMAZ_AI_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.AUTONOMAZ_AI_API_KEY}` },
      body: JSON.stringify({ userId: session.user.id, email: session.user.email, conversationId, channel: "web", message }),
      cache: "no-store",
      signal: AbortSignal.timeout(60000)
    });
    if (!response.ok) return NextResponse.json({ error: "AI service request failed", conversationId }, { status: 502 });
    const data = await response.json();
    const reply = data.reply ?? data.output_text ?? "I’m ready to help.";
    await db().query(
      "INSERT INTO portal_message(conversation_id,user_id,role,content) VALUES($1,$2,'assistant',$3)",
      [conversationId, session.user.id, reply]
    );
    await db().query(
      "UPDATE portal_conversation SET updated_at=now() WHERE id=$1 AND user_id=$2",
      [conversationId, session.user.id]
    );
    return NextResponse.json({ reply, conversationId });
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    console.error("chat turn failed", error);
    return NextResponse.json({ error: "Unable to process this conversation" }, { status: 502 });
  } finally {
    client.release();
  }
}
