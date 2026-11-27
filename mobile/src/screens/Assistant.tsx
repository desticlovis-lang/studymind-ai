import React, { useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "../api";
import { Button, Chip, NeedDoc, Notice, s } from "../components";
import { useApp } from "../state";
import { C, R, shadow } from "../theme";
import { LEVELS } from "../utils";

type Msg = { role: "user" | "ai"; text: string };

export default function Assistant() {
  const { doc, level, setLevel } = useApp();
  const insets = useSafeAreaInsets();
  const [q, setQ] = useState("");
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const scroll = useRef<ScrollView>(null);

  const send = async () => {
    if (!doc || !q.trim() || busy) return;
    const question = q.trim(); setQ(""); setErr(""); setBusy(true);
    setMsgs((m) => [...m, { role: "user", text: question }]);
    try { const r = await api.ask(doc.id, question, level); setMsgs((m) => [...m, { role: "ai", text: r.answer }]); }
    catch (e: any) { setErr(e.message); }
    setBusy(false);
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView ref={scroll} onContentSizeChange={() => scroll.current?.scrollToEnd()}
        contentContainerStyle={{ padding: 20, paddingTop: insets.top + 16, paddingBottom: 12 }} keyboardShouldPersistTaps="handled">
        <Text style={s.title}>Assistant</Text>
        <Text style={s.subtitle}>{doc ? `Questions sur : ${doc.title}` : "Posez vos questions sur votre cours."}</Text>
        <View style={{ flexDirection: "row", gap: 8, marginBottom: 8 }}>
          {LEVELS.map((l) => <Chip key={l} label={l} active={level === l} onPress={() => setLevel(l)} />)}
        </View>
        {!doc && <NeedDoc />}
        {msgs.map((m, i) => (
          <View key={i} style={{ alignSelf: m.role === "user" ? "flex-end" : "flex-start", maxWidth: "88%", marginVertical: 5,
            backgroundColor: m.role === "user" ? C.primary : C.card, padding: 12, borderRadius: R.lg, ...(m.role === "ai" ? shadow : {}) }}>
            <Text style={{ color: m.role === "user" ? "#fff" : C.text, lineHeight: 21 }}>{m.text}</Text>
          </View>
        ))}
        {busy && <Text style={{ color: C.sub, marginTop: 6 }}>StudyMind réfléchit…</Text>}
        {err !== "" && <Notice text={err} />}
      </ScrollView>
      <View style={{ flexDirection: "row", gap: 8, padding: 12, paddingBottom: 12, backgroundColor: C.card, borderTopWidth: 1, borderColor: C.border, alignItems: "flex-end" }}>
        <TextInput style={[s.input, { flex: 1, marginVertical: 0, maxHeight: 110 }]} value={q} onChangeText={setQ} multiline
          placeholder="Votre question…" placeholderTextColor={C.sub} editable={!!doc} />
        <View style={{ width: 110 }}><Button label="Envoyer" icon="send" onPress={send} disabled={!doc || !q.trim()} loading={busy} /></View>
      </View>
    </KeyboardAvoidingView>
  );
}
