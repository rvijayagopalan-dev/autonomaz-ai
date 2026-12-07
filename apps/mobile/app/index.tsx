import { useState } from "react";
import { Link } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { router } from "expo-router";
import { useEffect } from "react";
import { View, Text, TextInput, Pressable, FlatList, StyleSheet, KeyboardAvoidingView, Platform, Linking, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAudioRecorder, RecordingPresets, requestRecordingPermissionsAsync } from "expo-audio";

type Message = { id: string; role: "assistant" | "user"; text: string; time: string; voice?: boolean };
const API_URL = process.env.EXPO_PUBLIC_API_URL || "http://localhost:4000";
const WHATSAPP_NUMBER = process.env.EXPO_PUBLIC_WHATSAPP_NUMBER || "";
async function authHeaders() { const token = await SecureStore.getItemAsync("autonomaz.accessToken") || process.env.EXPO_PUBLIC_DEV_BEARER_TOKEN || ""; return token ? { Authorization: "Bearer " + token } : {}; }
const starter: Message[] = [
  { id: "welcome", role: "assistant", text: "Hello! I’m your AutonomaZ AI assistant. Ask me a question, explore your knowledge workspace, or send a voice message.", time: "Now" },
  { id: "hint", role: "assistant", text: "I can help with research, enterprise architecture, AI agents, business workflows and your connected factories.", time: "Now" }
];
export default function ChatScreen() {
  const [messages, setMessages] = useState<Message[]>(starter);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [recording, setRecording] = useState(false);
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  useEffect(() => { if (process.env.EXPO_PUBLIC_DEV_AUTH_BYPASS !== "true") SecureStore.getItemAsync("autonomaz.accessToken").then(token => { if (!token) router.replace("/login"); }); }, []);
  async function sendText() {
    const text = draft.trim(); if (!text || busy) return;
    setDraft(""); setMessages(m => [...m, { id: String(Date.now()), role: "user", text, time: "Now" }]); setBusy(true);
    try {
      const r = await fetch(API_URL + "/v1/chat", { method: "POST", headers: { "Content-Type": "application/json", ...(await authHeaders()) }, body: JSON.stringify({ message: text, channel: "mobile" }) });
      if (!r.ok) throw new Error("Assistant service unavailable");
      const data = await r.json();
      setMessages(m => [...m, { id: String(Date.now()+1), role: "assistant", text: data.reply || "I received your message.", time: "Now" }]);
    } catch {
      setMessages(m => [...m, { id: String(Date.now()+2), role: "assistant", text: "Demo mode: your message is ready. Configure EXPO_PUBLIC_API_URL and connect the AutonomaZ AI backend to enable live responses.", time: "Now" }]);
    } finally { setBusy(false); }
  }
  async function toggleVoice() {
    try {
      if (!recording) {
        const permission = await requestRecordingPermissionsAsync();
        if (!permission.granted) { Alert.alert("Microphone access", "Allow microphone access to send voice messages."); return; }
        await recorder.prepareToRecordAsync(); recorder.record(); setRecording(true);
      } else {
        await recorder.stop(); setRecording(false);
        const uri = recorder.uri;
        if (!uri) return;
        setMessages(m => [...m, { id: String(Date.now()), role: "user", text: "Voice message sent", time: "Now", voice: true }]);
        const body = new FormData();
        body.append("audio", { uri, name: "voice-message.m4a", type: "audio/m4a" } as any);
        body.append("channel", "mobile");
        setBusy(true);
        const response = await fetch(API_URL + "/v1/voice", { method: "POST", headers: await authHeaders(), body });
        if (!response.ok) throw new Error("Voice service unavailable");
        const data = await response.json();
        setMessages(m => [...m, { id: String(Date.now()+1), role: "assistant", text: data.reply || "I received your voice message.", time: "Now" }]);
      }
    } catch { setRecording(false); Alert.alert("Voice message", "Voice processing is not configured yet. Connect the backend speech-to-text and AI response providers."); }
  }
  function openWhatsApp() {
    if (!WHATSAPP_NUMBER) { Alert.alert("WhatsApp setup", "Set EXPO_PUBLIC_WHATSAPP_NUMBER to your AutonomaZ WhatsApp Business number."); return; }
    Linking.openURL("https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent("Hi AutonomaZ AI, I’d like to continue our conversation."));
  }
  return <SafeAreaView style={s.safe}>
    <View style={s.header}>
      <View style={s.brandMark}><Text style={s.brandGlyph}>A</Text></View>
      <View style={{flex:1}}><Text style={s.brand}>AutonomaZ AI</Text><Text style={s.status}>●  Intelligence, connected</Text></View>
      <Pressable onPress={openWhatsApp} style={s.waButton}><Text style={s.waText}>WhatsApp ↗</Text></Pressable>
    </View>
    <View style={s.context}><Text style={s.contextTitle}>YOUR AI WORKSPACE</Text><Text style={s.contextSub}>Personal intelligence · Enterprise agents · Research</Text><Link href="/live-voice" asChild><Pressable style={s.liveLink}><Text style={s.liveLinkText}>◉  Start live voice conversation</Text></Pressable></Link></View>
    <FlatList data={messages} keyExtractor={item=>item.id} contentContainerStyle={s.thread} renderItem={({item})=><View style={[s.row,item.role==="user"&&s.userRow]}><View style={[s.bubble,item.role==="user"?s.userBubble:s.aiBubble]}><Text style={s.message}>{item.voice?"◉  "+item.text:item.text}</Text><Text style={s.time}>{item.time}</Text></View></View>} />
    {busy&&<Text style={s.thinking}>AutonomaZ is thinking…</Text>}
    <KeyboardAvoidingView behavior={Platform.OS==="ios"?"padding":undefined}>
      <View style={s.composer}>
        <Pressable onPress={toggleVoice} style={[s.mic,recording&&s.recording]}><Text style={s.micText}>{recording?"■":"●"}</Text></Pressable>
        <TextInput value={draft} onChangeText={setDraft} placeholder="Message AutonomaZ…" placeholderTextColor="#78839B" multiline style={s.input} />
        <Pressable onPress={sendText} disabled={!draft.trim()||busy} style={[s.send,(!draft.trim()||busy)&&{opacity:.4}]}><Text style={s.sendText}>↑</Text></Pressable>
      </View>
      <Text style={s.footer}>{recording?"Recording… tap the button to send":"Text and voice conversations · Your workspace, everywhere"}</Text>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}
const s=StyleSheet.create({
 safe:{flex:1,backgroundColor:"#090D18"},header:{height:68,paddingHorizontal:18,flexDirection:"row",alignItems:"center",gap:12,borderBottomWidth:1,borderBottomColor:"#1D2638"},
 brandMark:{width:40,height:40,borderRadius:14,backgroundColor:"#7567F8",alignItems:"center",justifyContent:"center"},brandGlyph:{color:"white",fontSize:22,fontWeight:"800"},brand:{color:"#F6F7FB",fontSize:17,fontWeight:"700"},status:{color:"#70D6B2",fontSize:11,marginTop:3},waButton:{borderWidth:1,borderColor:"#2C8E70",paddingVertical:9,paddingHorizontal:11,borderRadius:12},waText:{color:"#76DDB5",fontSize:12,fontWeight:"700"},
 context:{padding:18,borderBottomWidth:1,borderBottomColor:"#1D2638"},liveLink:{alignSelf:"flex-start",marginTop:12,paddingVertical:9,paddingHorizontal:12,borderRadius:12,backgroundColor:"#292354",borderWidth:1,borderColor:"#7567F8"},liveLinkText:{color:"#DCD7FF",fontSize:12,fontWeight:"700"},contextTitle:{color:"#9C91FF",fontSize:10,fontWeight:"800",letterSpacing:1.6},contextSub:{color:"#9AA6BD",fontSize:12,marginTop:6},thread:{padding:16,gap:12,flexGrow:1},row:{flexDirection:"row",justifyContent:"flex-start"},userRow:{justifyContent:"flex-end"},bubble:{maxWidth:"86%",padding:14,borderRadius:18},aiBubble:{backgroundColor:"#151D2E",borderBottomLeftRadius:5,borderWidth:1,borderColor:"#26334B"},userBubble:{backgroundColor:"#5548C8",borderBottomRightRadius:5},message:{color:"#F4F6FC",fontSize:14,lineHeight:21},time:{color:"#AAB4C8",fontSize:10,marginTop:7,textAlign:"right"},thinking:{color:"#A99FFF",paddingHorizontal:20,fontSize:12},composer:{marginHorizontal:14,marginTop:8,padding:8,backgroundColor:"#151D2E",borderWidth:1,borderColor:"#2A3550",borderRadius:20,flexDirection:"row",alignItems:"flex-end",gap:8},mic:{width:40,height:40,borderRadius:14,backgroundColor:"#26334B",alignItems:"center",justifyContent:"center"},recording:{backgroundColor:"#B83E55"},micText:{color:"white",fontSize:16},input:{flex:1,color:"white",maxHeight:110,minHeight:40,paddingTop:10,paddingBottom:8,fontSize:14},send:{width:40,height:40,borderRadius:14,backgroundColor:"#7567F8",alignItems:"center",justifyContent:"center"},sendText:{color:"white",fontSize:23,fontWeight:"700"},footer:{color:"#68758D",fontSize:10,textAlign:"center",paddingVertical:10}
});