import { useEffect, useRef, useState } from "react";
import { View, Text, Pressable, StyleSheet, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as SecureStore from "expo-secure-store";
import { mediaDevices, RTCPeerConnection, RTCSessionDescription, MediaStream } from "react-native-webrtc";

const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:4000";
async function accessToken() { return (await SecureStore.getItemAsync("autonomaz.accessToken")) || process.env.EXPO_PUBLIC_DEV_BEARER_TOKEN || ""; }
type Status = "idle" | "connecting" | "connected" | "ended" | "error";
export default function LiveVoiceScreen() {
  const [status, setStatus] = useState<Status>("idle");
  const [lastText, setLastText] = useState("Your live voice session is private to your account.");
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const channelRef = useRef<any>(null);
  async function connect() {
    if (status === "connecting" || status === "connected") return;
    setStatus("connecting");
    try {
      const tokenResponse = await fetch(API_URL + "/v1/voice/realtime-session", {
        method: "POST", headers: { Authorization: "Bearer " + await accessToken(), "Content-Type": "application/json" }, body: "{}"
      });
      if (!tokenResponse.ok) throw new Error("Unable to create a secure voice session. Check sign-in and backend configuration.");
      const { value } = await tokenResponse.json();
      const pc = new RTCPeerConnection();
      pcRef.current = pc;
      const stream = await mediaDevices.getUserMedia({ audio: true, video: false });
      streamRef.current = stream;
      stream.getTracks().forEach(track => pc.addTrack(track, stream));
      pc.ontrack = () => setLastText("Connected. Speak naturally; you can interrupt the assistant.");
      pc.onconnectionstatechange = () => {
        if (pc.connectionState === "connected") setStatus("connected");
        if (pc.connectionState === "failed" || pc.connectionState === "disconnected") setStatus("error");
      };
      const channel = pc.createDataChannel("oai-events");
      channelRef.current = channel;
      channel.onmessage = (event: any) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === "response.output_audio_transcript.delta" || data.type === "response.output_text.delta") {
            setLastText(current => (current === "Connected. Speak naturally; you can interrupt the assistant." ? "" : current) + (data.delta ?? ""));
          }
          if (data.type === "conversation.item.input_audio_transcription.completed") setLastText("You: " + (data.transcript ?? ""));
        } catch { /* Ignore non-JSON data-channel events. */ }
      };
      const offer = await pc.createOffer({});
      await pc.setLocalDescription(offer);
      const sdp = offer.sdp ?? "";
      const answerResponse = await fetch("https://api.openai.com/v1/realtime/calls", {
        method: "POST", headers: { Authorization: "Bearer " + value, "Content-Type": "application/sdp" }, body: sdp
      });
      if (!answerResponse.ok) throw new Error("Realtime voice connection was rejected.");
      const answer = await answerResponse.text();
      await pc.setRemoteDescription(new RTCSessionDescription({ type: "answer", sdp: answer }));
      setStatus("connected");
      setLastText("Connected. Speak naturally; you can interrupt the assistant.");
    } catch (error: any) {
      setStatus("error"); await disconnect(); Alert.alert("Live voice unavailable", error?.message ?? "Please try again.");
    }
  }
  async function disconnect() {
    channelRef.current?.close(); channelRef.current = null;
    streamRef.current?.getTracks().forEach(track => track.stop()); streamRef.current = null;
    pcRef.current?.close(); pcRef.current = null;
    setStatus("ended");
  }
  useEffect(() => () => {
    channelRef.current?.close();
    streamRef.current?.getTracks().forEach(track => track.stop());
    pcRef.current?.close();
  }, []);
  return <SafeAreaView style={s.safe}>
    <View style={s.header}><Text style={s.brand}>AutonomaZ AI</Text><Text style={s.sub}>LIVE VOICE INTELLIGENCE</Text></View>
    <View style={s.center}>
      <View style={[s.orb, status === "connected" && s.orbLive, status === "connecting" && s.orbConnecting]}><Text style={s.orbText}>A</Text></View>
      <Text style={s.title}>{status === "connected" ? "Listening" : status === "connecting" ? "Connecting…" : "Talk to AutonomaZ"}</Text>
      <Text style={s.description}>{status === "connected" ? "Speak naturally. The assistant can respond in real time." : "A real-time, two-way voice conversation with your AutonomaZ intelligence workspace."}</Text>
      <View style={s.transcript}><Text style={s.transcriptLabel}>LIVE TRANSCRIPT</Text><Text style={s.transcriptText}>{lastText}</Text></View>
      <Pressable onPress={status === "connected" ? disconnect : connect} style={[s.action, status === "connected" && s.stop]}><Text style={s.actionText}>{status === "connected" ? "End conversation" : "Start voice conversation"}</Text></Pressable>
      <Text style={s.note}>Microphone access is used only during an active session. End the session to stop capture.</Text>
    </View>
  </SafeAreaView>;
}
const s=StyleSheet.create({
 safe:{flex:1,backgroundColor:"#090D18"},header:{padding:22,borderBottomWidth:1,borderColor:"#202A3E"},brand:{color:"#F7F7FC",fontSize:19,fontWeight:"800"},sub:{color:"#9D91FF",fontSize:10,letterSpacing:2,marginTop:5,fontWeight:"700"},
 center:{flex:1,alignItems:"center",justifyContent:"center",padding:26},orb:{width:148,height:148,borderRadius:74,backgroundColor:"#292354",borderWidth:2,borderColor:"#7567F8",alignItems:"center",justifyContent:"center",shadowColor:"#7567F8",shadowOpacity:.35,shadowRadius:28},orbLive:{backgroundColor:"#234F55",borderColor:"#65DDB4"},orbConnecting:{opacity:.65},orbText:{color:"white",fontSize:54,fontWeight:"900"},title:{color:"white",fontSize:24,fontWeight:"800",marginTop:28},description:{color:"#A5B0C5",fontSize:14,lineHeight:21,textAlign:"center",marginTop:10,maxWidth:300},transcript:{width:"100%",minHeight:105,backgroundColor:"#151D2E",borderColor:"#2A3550",borderWidth:1,borderRadius:18,padding:16,marginTop:34},transcriptLabel:{color:"#9D91FF",fontSize:10,fontWeight:"800",letterSpacing:1.4},transcriptText:{color:"#E8EBF4",fontSize:13,lineHeight:20,marginTop:10},action:{backgroundColor:"#7567F8",paddingVertical:16,paddingHorizontal:28,borderRadius:16,marginTop:28,width:"100%",alignItems:"center"},stop:{backgroundColor:"#B83E55"},actionText:{color:"white",fontWeight:"800",fontSize:15},note:{color:"#6F7B92",fontSize:10,textAlign:"center",lineHeight:16,marginTop:16}
});