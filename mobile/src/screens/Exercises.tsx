import React, { useState } from "react";
import { Text, TextInput, View } from "react-native";
import { api, Correction, Exercise } from "../api";
import { Badge, Button, Card, Loading, Notice, s } from "../components";
import { useApp } from "../state";
import { C } from "../theme";
import { tone } from "../utils";

const VERDICT = { correct: "Correct", partiel: "Partiellement juste", incorrect: "À revoir" } as const;

function ExerciseCard({ ex, index }: { ex: Exercise; index: number }) {
  const [answer, setAnswer] = useState("");
  const [res, setRes] = useState<Correction | null>(null);
  const [solution, setSolution] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const correct = async () => {
    setBusy(true); setErr("");
    try { setRes(await api.correct(ex.id, answer)); } catch (e: any) { setErr(e.message); }
    setBusy(false);
  };
  const reveal = async () => {
    try { setSolution((await api.solution(ex.id)).solution); } catch (e: any) { setErr(e.message); }
  };
  const shownSolution = res?.correction ?? solution;

  return (
    <Card>
      <Text style={{ fontWeight: "700", color: C.text, fontSize: 15 }}>Exercice {index + 1}</Text>
      <Text style={{ color: C.text, marginTop: 6, lineHeight: 22 }}>{ex.question}</Text>
      {ex.hint !== "" && <Text style={{ color: C.sub, marginTop: 6 }}>💡 Indice : {ex.hint}</Text>}
      {!res && (
        <>
          <TextInput style={[s.input, { minHeight: 90, textAlignVertical: "top" }]} multiline value={answer} onChangeText={setAnswer}
            placeholder="Rédigez votre réponse…" placeholderTextColor={C.sub} />
          <Button label="Corriger avec l'IA" icon="school" onPress={correct} loading={busy} disabled={!answer.trim()} />
          {!solution && <Button label="Voir le corrigé" icon="eye" variant="secondary" onPress={reveal} />}
        </>
      )}
      {err !== "" && <Notice text={err} />}
      {res && (
        <View style={{ marginTop: 10, gap: 8 }}>
          <Badge text={`${res.score}/${res.total} · ${VERDICT[res.verdict]}`} tone={tone(res.score * 10)} />
          <Text style={{ color: C.text, lineHeight: 22 }}>{res.feedback}</Text>
        </View>
      )}
      {shownSolution !== "" && (
        <View style={{ backgroundColor: C.primarySoft, borderRadius: 12, padding: 12, marginTop: 10 }}>
          <Text style={{ fontWeight: "700", color: C.primaryDark, marginBottom: 4 }}>Corrigé</Text>
          <Text style={{ color: C.text, lineHeight: 22 }}>{shownSolution}</Text>
        </View>
      )}
    </Card>
  );
}

export default function Exercises() {
  const { doc, level } = useApp();
  const [list, setList] = useState<Exercise[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [batch, setBatch] = useState(0);
  if (!doc) return null;

  const gen = async () => {
    setBusy(true); setErr(""); setList([]);
    try { setList((await api.exercises(doc.id, 3, level)).exercises); setBatch((b) => b + 1); }
    catch (e: any) { setErr(e.message); }
    setBusy(false);
  };

  return (
    <>
      <Button label={list.length ? "Nouveaux exercices" : `Générer des exercices (${level})`} icon="sparkles" onPress={gen} loading={busy} />
      {busy && <Loading text="Préparation des exercices et des corrigés…" />}
      {err !== "" && <Notice text={err} />}
      {list.map((ex, i) => <ExerciseCard key={`${batch}-${ex.id}`} ex={ex} index={i} />)}
    </>
  );
}
