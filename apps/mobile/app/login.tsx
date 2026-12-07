import { useEffect } from "react";
import { View, Text, Pressable, StyleSheet, ActivityIndicator, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as SecureStore from "expo-secure-store";
import * as WebBrowser from "expo-web-browser";
import { makeRedirectUri, ResponseType, useAuthRequest, useAutoDiscovery, exchangeCodeAsync } from "expo-auth-session";
import { router } from "expo-router";
WebBrowser.maybeCompleteAuthSession();

const issuer = process.env.EXPO_PUBLIC_OIDC_ISSUER ?? "";
const clientId = process.env.EXPO_PUBLIC_OIDC_CLIENT_ID ?? "";
const redirectUri = makeRedirectUri({ scheme: "autonomaz", path: "auth/callback" });
export default function LoginScreen() {
  const discovery = useAutoDiscovery(issuer || "https://invalid.example");
  const [request, response, promptAsync] = useAuthRequest({
    clientId, redirectUri, responseType: ResponseType.Code, scopes: ["openid", "profile", "email"],
    usePKCE: true
  }, discovery);
  useEffect(() => {
    async function complete() {
      if (response?.type !== "success" || !request?.codeVerifier || !discovery) return;
      try {
        const token = await exchangeCodeAsync({ clientId, code: response.params.code, redirectUri, extraParams: { code_verifier: request.codeVerifier } }, discovery);
        if (!token.accessToken) throw new Error("Identity provider did not return an access token.");
        await SecureStore.setItemAsync("autonomaz.accessToken", token.accessToken);
        if (token.refreshToken) await SecureStore.setItemAsync("autonomaz.refreshToken", token.refreshToken);
        router.replace("/");
      } catch (error: any) { Alert.alert("Sign-in failed", error?.message ?? "Please try again."); }
    }
    complete();
  }, [response, request, discovery]);
  const configured = Boolean(issuer && clientId);
  return <SafeAreaView style={s.safe}><View style={s.panel}>
    <View style={s.mark}><Text style={s.markText}>A</Text></View>
    <Text style={s.title}>AutonomaZ AI</Text>
    <Text style={s.sub}>Your intelligence. Across every conversation.</Text>
    <Text style={s.copy}>Sign in securely to access your personal workspace, enterprise agents and connected WhatsApp conversations.</Text>
    <Pressable disabled={!configured || !request || !discovery} onPress={() => promptAsync()} style={[s.button, (!configured || !request || !discovery) && { opacity: .45 }]}><Text style={s.buttonText}>{response?.type === "success" ? "Completing sign-in…" : "Continue with secure sign-in"}</Text></Pressable>
    {!configured && <Text style={s.warning}>Configure EXPO_PUBLIC_OIDC_ISSUER and EXPO_PUBLIC_OIDC_CLIENT_ID to enable sign-in.</Text>}
    {response?.type === "success" && <ActivityIndicator color="#9D91FF" style={{marginTop:14}} />}
    <Text style={s.foot}>OAuth 2.0 Authorization Code + PKCE · Tokens stored in device secure storage</Text>
  </View></SafeAreaView>;
}
const s=StyleSheet.create({safe:{flex:1,backgroundColor:"#090D18",justifyContent:"center",padding:24},panel:{backgroundColor:"#151D2E",borderWidth:1,borderColor:"#2A3550",borderRadius:26,padding:24,alignItems:"center"},mark:{width:64,height:64,borderRadius:20,backgroundColor:"#7567F8",alignItems:"center",justifyContent:"center"},markText:{fontSize:36,color:"white",fontWeight:"900"},title:{fontSize:26,color:"white",fontWeight:"900",marginTop:20},sub:{fontSize:13,color:"#A99FFF",marginTop:7},copy:{fontSize:14,color:"#A5B0C5",textAlign:"center",lineHeight:22,marginTop:24},button:{backgroundColor:"#7567F8",borderRadius:15,padding:16,width:"100%",alignItems:"center",marginTop:28},buttonText:{color:"white",fontWeight:"800"},warning:{color:"#E8C47A",fontSize:11,textAlign:"center",lineHeight:17,marginTop:16},foot:{color:"#68758D",fontSize:10,textAlign:"center",marginTop:24,lineHeight:16}});
