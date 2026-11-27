import React, { useState } from "react";
import { Alert, Pressable, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { api } from "../api";
import { Button, Notice, Screen, s } from "../components";
import { useApp } from "../state";
import { C } from "../theme";

function Field({ icon, secure, ...p }: any) {
  const [hide, setHide] = useState(!!secure);
  return (
    <View style={[s.input, { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 4 }]}>
      <Ionicons name={icon} size={20} color={C.sub} />
      <TextInput {...p} secureTextEntry={hide} autoCapitalize="none" placeholderTextColor={C.sub} style={{ flex: 1, fontSize: 15, paddingVertical: 8, color: C.text }} />
      {secure && <Pressable onPress={() => setHide(!hide)}><Ionicons name={hide ? "eye-off" : "eye"} size={20} color={C.sub} /></Pressable>}
    </View>
  );
}

export function Login() {
  const nav = useNavigation<any>(); const { signIn } = useApp();
  const [email, setEmail] = useState(""); const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  const go = async () => {
    setBusy(true); setErr("");
    try { await signIn(await api.login(email, pw)); } catch (e: any) { setErr(e.message); setBusy(false); }
  };
  return (
    <Screen title="Connexion" subtitle="Accédez à votre espace étudiant" back>
      <Field icon="mail" placeholder="Adresse e-mail" value={email} onChangeText={setEmail} keyboardType="email-address" />
      <Field icon="lock-closed" placeholder="Mot de passe" value={pw} onChangeText={setPw} secure />
      {err !== "" && <Notice text={err} />}
      <Button label="Se connecter" onPress={go} loading={busy} disabled={!email || !pw} />
      <Button label="Continuer avec Google" icon="logo-google" variant="secondary" onPress={() => Alert.alert("Bientôt disponible", "La connexion Google sera ajoutée prochainement.")} />
      <Pressable onPress={() => nav.navigate("Signup")}><Text style={{ color: C.primary, textAlign: "center", marginTop: 12, fontWeight: "600" }}>Créer un compte</Text></Pressable>
    </Screen>
  );
}

export function Signup() {
  const nav = useNavigation<any>(); const { signIn } = useApp();
  const [f, setF] = useState({ name: "", email: "", pw: "", pw2: "" });
  const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  const set = (k: string) => (v: string) => setF({ ...f, [k]: v });
  const go = async () => {
    if (f.pw !== f.pw2) return setErr("Les mots de passe ne correspondent pas");
    setBusy(true); setErr("");
    try { await signIn(await api.register(f.name, f.email, f.pw)); } catch (e: any) { setErr(e.message); setBusy(false); }
  };
  return (
    <Screen title="Créer un compte" subtitle="Rejoignez StudyMind AI" back>
      <Field icon="person" placeholder="Nom complet" value={f.name} onChangeText={set("name")} autoCapitalize="words" />
      <Field icon="mail" placeholder="Adresse e-mail" value={f.email} onChangeText={set("email")} keyboardType="email-address" />
      <Field icon="lock-closed" placeholder="Mot de passe (8 caractères min.)" value={f.pw} onChangeText={set("pw")} secure />
      <Field icon="lock-closed" placeholder="Confirmer le mot de passe" value={f.pw2} onChangeText={set("pw2")} secure />
      {err !== "" && <Notice text={err} />}
      <Button label="S'inscrire" onPress={go} loading={busy} disabled={!f.name || !f.email || !f.pw} />
      <Pressable onPress={() => nav.navigate("Login")}><Text style={{ color: C.primary, textAlign: "center", marginTop: 12, fontWeight: "600" }}>J'ai déjà un compte</Text></Pressable>
    </Screen>
  );
}
