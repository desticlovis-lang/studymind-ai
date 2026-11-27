import React, { useCallback, useState } from "react";
import { Text, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { api, Progress } from "../api";
import { Badge, Bar, Card, Notice, Ring, Screen, SectionTitle, Segmented } from "../components";
import { C } from "../theme";
import { frDate, percent, tone } from "../utils";

export default function Stats() {
  const [p, setP] = useState<Progress | null>(null);
  const [tab, setTab] = useState("Progression");
  const [err, setErr] = useState("");
  useFocusEffect(useCallback(() => { api.progress().then(setP).catch((e) => setErr(e.message)); }, []));

  return (
    <Screen title="Mes statistiques" back>
      <Segmented options={["Progression", "Résultats"]} value={tab} onChange={setTab} />
      {err !== "" && <Notice text={err} />}
      {p && tab === "Progression" && (
        <>
          <Ring pct={p.average_percent} />
          <SectionTitle text="Par type" />
          <Card><Bar label="QCM" pct={p.by_kind.qcm} /><Bar label="Exercices corrigés" pct={p.by_kind.exercice} /></Card>
          <SectionTitle text="Par matière" />
          <Card>
            {Object.keys(p.by_subject).length === 0 ? <Text style={{ color: C.sub }}>Pas encore de résultats.</Text>
              : Object.entries(p.by_subject).map(([k, v]) => <Bar key={k} label={k} pct={v} />)}
          </Card>
        </>
      )}
      {p && tab === "Résultats" && (
        p.history.length === 0 ? <Notice kind="info" text="Aucun résultat pour l'instant." /> :
        p.history.map((h, i) => (
          <Card key={i} style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: "600", color: C.text }} numberOfLines={1}>{h.title}</Text>
              <Text style={{ color: C.sub, fontSize: 12 }}>{h.subject} · {h.kind === "qcm" ? "QCM" : "Exercice"} · {frDate(h.created)}</Text>
            </View>
            <Badge text={`${h.score}/${h.total}`} tone={tone(percent(h.score, h.total))} />
          </Card>
        ))
      )}
    </Screen>
  );
}
