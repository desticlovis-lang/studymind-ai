import React, { useCallback, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import * as DocumentPicker from "expo-document-picker";
import { Ionicons } from "@expo/vector-icons";
import { api, Doc } from "../api";
import { Button, Card, Notice, Screen, SectionTitle, s } from "../components";
import { useApp } from "../state";
import { C } from "../theme";

export default function Documents() {
  const { setDoc } = useApp();
  const nav = useNavigation<any>();
  const [docs, setDocs] = useState<Doc[]>([]);
  const [subject, setSubject] = useState("");
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const load = () => api.docs().then(setDocs).catch((e) => setErr(e.message));
  useFocusEffect(useCallback(() => { load(); }, []));

  const pick = async () => {
    const r = await DocumentPicker.getDocumentAsync({ type: ["application/pdf", "text/plain"] });
    if (r.canceled) return;
    const f = r.assets[0];
    setBusy(true); setErr("");
    try { await api.upload(f.uri, f.name, f.mimeType ?? "application/pdf", subject || "Général"); await load(); }
    catch (e: any) { setErr(e.message); }
    setBusy(false);
  };
  const open = (d: Doc) => { setDoc(d); nav.navigate("DocDetail"); };

  const q = search.trim().toLowerCase();
  const shown = docs.filter((d) => !q || d.title.toLowerCase().includes(q) || d.subject.toLowerCase().includes(q));
  const subjects = [...new Set(shown.map((d) => d.subject))];

  return (
    <Screen title="Mes cours" subtitle="Classés par matière.">
      <TextInput style={s.input} value={search} onChangeText={setSearch} placeholder="Rechercher une matière ou un document…" placeholderTextColor={C.sub} />
      <Card>
        <Text style={{ color: C.sub, fontWeight: "600" }}>Matière du prochain document</Text>
        <TextInput style={s.input} value={subject} onChangeText={setSubject} placeholder="ex. Mathématiques" placeholderTextColor={C.sub} />
        <Button label="Importer un PDF ou TXT" icon="cloud-upload" onPress={pick} loading={busy} />
      </Card>
      {err !== "" && <Notice text={err} />}
      {docs.length === 0 && <Notice kind="info" text="Aucun cours pour l'instant." />}
      {subjects.map((sub) => (
        <View key={sub}>
          <SectionTitle text={`${sub} · ${shown.filter((d) => d.subject === sub).length} document(s)`} />
          {shown.filter((d) => d.subject === sub).map((d) => (
            <Pressable key={d.id} onPress={() => open(d)}>
              <Card style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                <Ionicons name="document-text" size={26} color={C.primary} />
                <View style={{ flex: 1 }}>
                  <Text style={{ color: C.text, fontWeight: "600" }} numberOfLines={2}>{d.title}</Text>
                  <Text style={{ color: C.sub, fontSize: 12 }}>{d.exercises ?? 0} exercice(s)</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={C.sub} />
              </Card>
            </Pressable>
          ))}
        </View>
      ))}
    </Screen>
  );
}
