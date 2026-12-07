"use client";
import { useEffect, useState } from "react";
import { ArrowUp, Bot, ChevronDown, CircleStop, MessageSquarePlus, Sparkles } from "lucide-react";
type Message = { role: "user" | "assistant"; content: string };
type Conversation = { id: string; title: string };
const suggestions = ["Explain an enterprise AI reference architecture", "Help me design a GCP landing zone", "Research the latest agentic AI patterns", "Create a product strategy and roadmap"];

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  useEffect(() => {
    fetch("/api/chat").then(r => r.ok ? r.json() : null).then(d => { if (d?.conversations) setConversations(d.conversations); }).catch(() => {});
  }, []);
  async function openConversation(id: string) {
    setConversationId(id); setMessages([]);
    try {
      const r = await fetch("/api/chat?conversationId=" + encodeURIComponent(id));
      const d = await r.json();
      if (r.ok) setMessages((d.messages ?? []).map((m: any) => ({ role: m.role, content: m.content })));
    } catch {}
  }
  async function send(text = input) {
    const value = text.trim(); if (!value || busy) return;
    setInput(""); setMessages(m => [...m, { role: "user", content: value }]); setBusy(true);
    try {
      const response = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: value, conversationId }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Assistant service unavailable");
      setConversationId(data.conversationId ?? conversationId);
      setMessages(m => [...m, { role: "assistant", content: data.reply ?? "I’m ready. What would you like to explore?" }]);
      fetch("/api/chat").then(r => r.ok ? r.json() : null).then(d => { if (d?.conversations) setConversations(d.conversations); }).catch(() => {});
    } catch (error) {
      setMessages(m => [...m, { role: "assistant", content: error instanceof Error ? error.message : "Unable to reach AutonomaZ AI." }]);
    } finally { setBusy(false); }
  }
  function newChat() { setMessages([]); setConversationId(null); }
  return <main className="chat-page">
    <div className="chat-top"><div><div className="eyebrow">CONVERSATIONAL INTELLIGENCE</div><h1>AI Workspace</h1><p>Your context-aware AutonomaZ assistant</p></div>
      <div className="chat-actions"><select aria-label="Recent conversations" value={conversationId ?? ""} onChange={e => e.target.value ? openConversation(e.target.value) : newChat()}><option value="">Recent conversations</option>{conversations.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}</select><button className="btn btn-outline" onClick={newChat}><MessageSquarePlus size={15}/> New chat</button></div>
    </div>
    <div className="chat-stage">{messages.length === 0 ? <div className="chat-empty"><div className="chat-orb"><Bot size={33}/></div><div className="eyebrow">AUTONOMAZ AI</div><h2>What can I help you <span className="gradient">think through?</span></h2><p>Explore ideas, solve complex problems and turn knowledge into action.</p><div className="suggestion-grid">{suggestions.map(item => <button key={item} onClick={() => send(item)}>{item}<ArrowUp size={14}/></button>)}</div></div> :
      <div className="messages">{messages.map((m, i) => <div className={m.role === "user" ? "message-row user-message" : "message-row"} key={i}><div className="message-avatar">{m.role === "assistant" ? <Bot size={17}/> : <span>Y</span>}</div><div className="message-body"><b>{m.role === "assistant" ? "AutonomaZ AI" : "You"}</b><p>{m.content}</p></div></div>)}{busy && <div className="message-row"><div className="message-avatar"><Bot size={17}/></div><div className="message-body"><b>AutonomaZ AI</b><p className="typing">Thinking through your request…</p></div></div>}</div>}
    </div>
    <div className="composer-wrap"><form className="composer" onSubmit={e => { e.preventDefault(); send(); }}><textarea value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }} placeholder="Message AutonomaZ AI…" rows={2}/><div className="composer-tools"><div><span className="model-chip"><Sparkles size={13}/> AutonomaZ Intelligence <ChevronDown size={13}/></span><span className="composer-hint">AI can make mistakes. Verify important information.</span></div><button className="send-button" disabled={!input.trim() || busy} aria-label="Send message">{busy ? <CircleStop size={17}/> : <ArrowUp size={19}/>}</button></div></form></div>
  </main>;
}
