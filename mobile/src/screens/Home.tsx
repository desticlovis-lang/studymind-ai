import React, { useCallback, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api, Doc, Progress } from "../api";
import { Avatar, Badge, Button, Card, Notice, SectionTitle, Stat } from "../components";
import { useApp } from "../state";
import { C } from "../theme";
import { frDate, greeting, percent, tone } from "../utils";

const TILES = ["#3b82f6", "#8b5cf6", "#14b8a6", "#f59e0b", "#ec4899", "#22c55e"];

export default function Home() {
  const { user, profile, changePhoto, doc, refreshUser } = useApp();
  const nav = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const [prog, setProg] = useState<Progress | null>(null);
  const [docs, setDocs] = useState<Doc[]>([]);
  const [err, setErr] = useState("");

  useFocusEffect(useCallback(() => {
    Promise.all([api.progress(), api.docs(), refreshUser()]).then(([p, d]) => { setProg(p); setDocs(d); setErr(""); }).catch((e) => setErr(e.message));
  }, []));
  const subjects = [...new Set(docs.map((d) => d.subject))];

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={{ backgroundColor: C.primary, paddingTop: insets.top + 24, paddingBottom: 64, paddingHorizontal: 20, borderBottomLeftRadius: 32, borderBottomRightRadius: 32 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
          <Avatar uri={profile.photoUri} name={user?.name ?? ""} size={84} onPress={changePhoto} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: "#c7d2fe", fontSize: 14 }}>{greeting(new Date().getHours())},</Text>
            <Text style={{ color: "#fff", fontSize: 24, fontWeight: "800" }} numberOfLines={1}>{user?.name} 👋</Text>
            <Text style={{ color: "#c7d2fe", fontSize: 13 }}>Continuez votre progression</Text>
          </View>
        </View>
      </View>
      <View style={{ paddingHorizontal: 20, marginTop: -36, paddingBottom: 40 }}>
        <Card style={{ flexDirection: "row" }}>
          <Stat icon="book" label="Cours" value={String(docs.length)} />
          <Stat icon="checkmark-done" label="Tests" value={String(prog?.tests_count ?? 0)} />
          <Stat icon="trending-up" label="Moyenne" value={`${prog?.average_percent ?? 0}%`} />
        </Card>
        {err !== "" && <Notice text={err} />}

        {user?.plan === "free" && (
          <Pressable onPress={() => nav.navigate("Pro")}>
            <Card style={{ backgroundColor: C.primaryDark }}>
              <Text style={{ color: "#fff", fontWeight: "800", fontSize: 16 }}>👑 Version Pro disponible</Text>
              <Text style={{ color: "#c7d2fe", marginTop: 4 }}>Exercices illimités pour seulement 5 DH/mois !</Text>
              <Text style={{ color: "#fbbf24", fontWeight: "700", marginTop: 8 }}>Passer en Pro →</Text>
            </Card>
          </Pressable>
        )}

        <SectionTitle text="Mes matières" />
        {subjects.length === 0 ? <Notice kind="info" text="Importez un cours pour créer votre première matière." /> : (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
            {subjects.map((s, i) => (
              <Pressable key={s} onPress={() => nav.navigate("Cours")} style={{ width: "48%", backgroundColor: TILES[i % TILES.length], padding: 16, borderRadius: 16 }}>
                <Text style={{ color: "#fff", fontWeight: "800" }} numberOfLines={1}>{s}</Text>
                <Text style={{ color: "#fff", opacity: 0.85, fontSize: 12 }}>{docs.filter((d) => d.subject === s).length} document(s)</Text>
              </Pressable>
            ))}
          </View>
        )}

        <SectionTitle text="Cours actif" />
        <Card>
          <Text style={{ fontWeight: "700", color: C.text, fontSize: 16 }}>{doc ? doc.title : "Aucun cours sélectionné"}</Text>
          <Button label={doc ? "Changer de cours" : "Choisir un cours"} icon="library" variant="secondary" onPress={() => nav.navigate("Cours")} />
          {doc && <Button label="S'entraîner" icon="flash" onPress={() => nav.navigate("Practice")} />}
        </Card>

        <SectionTitle text="Activité récente" />
        {prog && prog.history.length === 0 && <Notice kind="info" text="Vos résultats de QCM et d'exercices apparaîtront ici." />}
        {prog?.history.slice(0, 3).map((h, i) => {
          const pct = percent(h.score, h.total);
          return (
            <Card key={i} style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: "600", color: C.text }} numberOfLines={1}>{h.title}</Text>
                <Text style={{ color: C.sub, fontSize: 12 }}>{h.kind === "qcm" ? "QCM" : "Exercice"} · {frDate(h.created)}</Text>
              </View>
              <Badge text={`${h.score}/${h.total}`} tone={tone(pct)} />
            </Card>
          );
        })}
        <Button label="Voir mes statistiques" icon="stats-chart" variant="secondary" onPress={() => nav.navigate("Stats")} />
      </View>
    </ScrollView>
  );
}
