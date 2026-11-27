import React, { useState } from "react";
import { Text, TextInput, View } from "react-native";
import { api } from "../api";
import { Button, Card, Loading, Notice, Screen, s } from "../components";
import { C } from "../theme";
import { frDate } from "../utils";

export default function Planning() {
  const [date, setDate] = useState("");
  const [hours, setHours] = useState("2");
  const [plan, setPlan] = useState<{ date: string; tasks: string[] }[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const go = async () => {
    setBusy(true); setErr(""); setPlan([]);
    try { setPlan((await api.planning(date.trim(), Number(hours.replace(",", ".")))).plan); }
    catch (e: any) { setErr(e.message); }
    setBusy(false);
  };

  return (
    <Screen title="Planning" subtitle="Un programme de révision adapté à vos cours et à votre date d'examen.">
      <Card>
        <Text style={{ color: C.sub, fontWeight: "600" }}>Date de l'examen</Text>
        <TextInput style={s.input} value={date} onChangeText={setDate} placeholder="AAAA-MM-JJ" placeholderTextColor={C.sub} />
        <Text style={{ color: C.sub, fontWeight: "600" }}>Heures de révision par jour</Text>
        <TextInput style={s.input} value={hours} onChangeText={setHours} keyboardType="numeric" />
        <Button label="Générer mon planning" icon="calendar" onPress={go} loading={busy} disabled={!date.trim()} />
      </Card>
      {busy && <Loading text="Construction du planning…" />}
      {err !== "" && <Notice text={err} />}
      {plan.map((d) => (
        <Card key={d.date}>
          <Text style={{ fontWeight: "800", color: C.primary, marginBottom: 6 }}>{frDate(d.date)}</Text>
          {d.tasks.map((t, i) => <View key={i} style={{ flexDirection: "row", gap: 8, marginVertical: 2 }}><Text style={{ color: C.primary }}>•</Text><Text style={{ flex: 1, color: C.text }}>{t}</Text></View>)}
        </Card>
      ))}
    </Screen>
  );
}
