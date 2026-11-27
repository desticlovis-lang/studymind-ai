import React, { useState } from "react";
import { Pressable, Text } from "react-native";
import { api, Qcm as Q } from "../api";
import { Badge, Button, Card, Loading, Notice } from "../components";
import { useApp } from "../state";
import { C } from "../theme";
import { percent, tone } from "../utils";

export default function Qcm() {
  const { doc } = useApp();
  const [qs, setQs] = useState<Q[]>([]);
  const [picked, setPicked] = useState<Record<number, number>>({});
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  if (!doc) return null;

  const score = qs.filter((q, i) => picked[i] === q.answer).length;
  const gen = async () => {
    setBusy(true); setErr(""); setPicked({}); setDone(false); setQs([]);
    try { setQs((await api.quiz(doc.id, 5)).questions); } catch (e: any) { setErr(e.message); }
    setBusy(false);
  };
  const finish = async () => {
    setDone(true);
    try { await api.addResult(doc.id, score, qs.length, "qcm"); } catch (e: any) { setErr(e.message); }
  };

  return (
    <>
      <Button label={qs.length ? "Nouveau QCM" : "Générer un QCM"} icon="sparkles" onPress={gen} loading={busy} />
      {busy && <Loading text="Création du QCM…" />}
      {err !== "" && <Notice text={err} />}
      {qs.map((q, i) => (
        <Card key={i}>
          <Text style={{ fontWeight: "700", color: C.text, marginBottom: 8 }}>{i + 1}. {q.question}</Text>
          {q.options.map((o, k) => {
            const sel = picked[i] === k, good = done && k === q.answer, bad = done && sel && k !== q.answer;
            return (
              <Pressable key={k} disabled={done} onPress={() => setPicked({ ...picked, [i]: k })}
                style={{ padding: 12, borderRadius: 12, marginVertical: 3, borderWidth: 1.5,
                  borderColor: good ? C.ok : bad ? C.bad : sel ? C.primary : C.border,
                  backgroundColor: good ? C.okSoft : bad ? C.badSoft : sel ? C.primarySoft : "#fff" }}>
                <Text style={{ color: C.text }}>{o}</Text>
              </Pressable>
            );
          })}
          {done && q.explanation !== "" && <Text style={{ color: C.sub, marginTop: 8 }}>💡 {q.explanation}</Text>}
        </Card>
      ))}
      {qs.length > 0 && !done && <Button label="Valider mes réponses" icon="checkmark-circle" onPress={finish} disabled={Object.keys(picked).length < qs.length} />}
      {done && <Card><Text style={{ color: C.sub }}>Votre score</Text><Badge text={`${score}/${qs.length} · ${percent(score, qs.length)}%`} tone={tone(percent(score, qs.length))} /></Card>}
    </>
  );
}
