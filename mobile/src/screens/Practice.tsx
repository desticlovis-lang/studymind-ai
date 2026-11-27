import React, { useState } from "react";
import { View } from "react-native";
import { useRoute } from "@react-navigation/native";
import { Chip, NeedDoc, Screen, Segmented } from "../components";
import { useApp } from "../state";
import { LEVELS } from "../utils";
import Exercises from "./Exercises";
import Qcm from "./Qcm";

export default function Practice() {
  const { doc, level, setLevel } = useApp();
  const route = useRoute<any>();
  const [mode, setMode] = useState<string>(route.params?.mode ?? "Exercices corrigés");
  return (
    <Screen title="Entraînement" subtitle={doc ? doc.title : "Testez vos connaissances"} back>
      {!doc ? <NeedDoc /> : (
        <>
          <Segmented options={["Exercices corrigés", "QCM"]} value={mode} onChange={setMode} />
          {mode !== "QCM" && (
            <View style={{ flexDirection: "row", gap: 8, marginBottom: 6 }}>
              {LEVELS.map((l) => <Chip key={l} label={l} active={level === l} onPress={() => setLevel(l)} />)}
            </View>
          )}
          {mode === "QCM" ? <Qcm /> : <Exercises />}
        </>
      )}
    </Screen>
  );
}
