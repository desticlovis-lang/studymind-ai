import React, { useState } from "react";
import { Text } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { api } from "../api";
import { Button, Card, Loading, Notice, Screen, SectionTitle, Segmented } from "../components";
import { useApp } from "../state";
import { C } from "../theme";

export default function DocDetail() {
  const { doc } = useApp();
  const nav = useNavigation<any>();
  const [tab, setTab] = useState("Résumé");
  const [text, setText] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  if (!doc) return null;

  const gen = async (kind: "Résumé" | "Fiches") => {
    setBusy(true); setErr("");
    try { const t = kind === "Résumé" ? (await api.summary(doc.id)).summary : (await api.sheet(doc.id)).sheet; setText({ ...text, [kind]: t }); }
    catch (e: any) { setErr(e.message); }
    setBusy(false);
  };

  return (
    <Screen title={doc.title} subtitle={doc.subject} back>
      <Segmented options={["Résumé", "Questions", "Fiches"]} value={tab} onChange={setTab} />
      {tab === "Questions" ? (
        <Card>
          <Text style={{ color: C.text, lineHeight: 22 }}>Posez vos questions sur ce cours à l'assistant, avec des réponses adaptées à votre niveau.</Text>
          <Button label="Ouvrir l'assistant" icon="chatbubbles" onPress={() => nav.navigate("Main", { screen: "IA" })} />
        </Card>
      ) : (
        <>
          <Button label={tab === "Résumé" ? "Générer le résumé" : "Générer la fiche de révision"} icon="sparkles" onPress={() => gen(tab as any)} loading={busy} />
          {busy && <Loading text="Rédaction en cours…" />}
          {err !== "" && <Notice text={err} />}
          {text[tab] ? <Card><Text style={{ color: C.text, lineHeight: 22 }}>{text[tab]}</Text></Card> : null}
        </>
      )}
      <SectionTitle text="Exercices recommandés" />
      <Button label="QCM sur ce cours" icon="checkbox" variant="secondary" onPress={() => nav.navigate("Practice", { mode: "QCM" })} />
      <Button label="Exercices corrigés" icon="school" variant="secondary" onPress={() => nav.navigate("Practice", { mode: "Exercices corrigés" })} />
    </Screen>
  );
}
