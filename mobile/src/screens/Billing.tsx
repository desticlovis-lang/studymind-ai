import React, { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { api, Method } from "../api";
import { Button, Card, Notice, Screen } from "../components";
import { useApp } from "../state";
import { C } from "../theme";

const BENEFITS = ["Exercices et QCM illimités", "Accès à tous les contenus", "Statistiques détaillées", "Support prioritaire"];
const METHODS: { id: Method; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { id: "card", label: "Carte bancaire", icon: "card" }, { id: "orange_money", label: "Orange Money", icon: "phone-portrait" },
  { id: "inwi_money", label: "Inwi Money", icon: "phone-portrait" }, { id: "cash", label: "Paiement à la livraison", icon: "cash" },
];

export function Pro() {
  const { user } = useApp();
  const nav = useNavigation<any>();
  return (
    <Screen title="Version Pro 👑" subtitle="Débloquez tout le potentiel de StudyMind AI" back>
      <Card>
        {BENEFITS.map((b) => <View key={b} style={{ flexDirection: "row", gap: 10, marginVertical: 5 }}><Ionicons name="checkmark-circle" size={20} color={C.ok} /><Text style={{ color: C.text }}>{b}</Text></View>)}
      </Card>
      <Card style={{ backgroundColor: C.warnSoft, alignItems: "center" }}>
        <Text style={{ fontSize: 34, fontWeight: "800", color: C.text }}>5 DH <Text style={{ fontSize: 16 }}>/ mois</Text></Text>
        <Text style={{ color: C.warn }}>Un petit prix pour de grandes ambitions !</Text>
      </Card>
      {user?.plan === "pro" ? <Notice kind="info" text="Votre abonnement Pro est actif." />
        : <Button label="S'abonner maintenant" icon="flash" onPress={() => nav.navigate("Payment")} />}
    </Screen>
  );
}

export function Payment() {
  const { refreshUser } = useApp();
  const nav = useNavigation<any>();
  const [method, setMethod] = useState<Method>("card");
  const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  const pay = async () => {
    setBusy(true); setErr("");
    try { await api.subscribe(method); await refreshUser(); nav.navigate("Success"); } catch (e: any) { setErr(e.message); setBusy(false); }
  };
  return (
    <Screen title="Paiement" subtitle="Choisissez votre moyen de paiement" back>
      <Notice kind="info" text="Mode démonstration : aucun paiement réel n'est effectué." />
      {METHODS.map((m) => (
        <Pressable key={m.id} onPress={() => setMethod(m.id)}>
          <Card style={{ flexDirection: "row", alignItems: "center", gap: 12, borderWidth: method === m.id ? 2 : 0, borderColor: C.primary }}>
            <Ionicons name={m.icon} size={24} color={C.primary} />
            <Text style={{ flex: 1, fontWeight: "600", color: C.text }}>{m.label}</Text>
            <Ionicons name={method === m.id ? "radio-button-on" : "radio-button-off"} size={22} color={method === m.id ? C.primary : C.sub} />
          </Card>
        </Pressable>
      ))}
      {err !== "" && <Notice text={err} />}
      <Button label="Valider le paiement" icon="lock-closed" onPress={pay} loading={busy} />
    </Screen>
  );
}

export function Success() {
  const nav = useNavigation<any>();
  return (
    <View style={{ flex: 1, backgroundColor: C.bg, alignItems: "center", justifyContent: "center", padding: 28 }}>
      <Ionicons name="checkmark-circle" size={110} color={C.ok} />
      <Text style={{ fontSize: 28, fontWeight: "800", color: C.text, marginTop: 8 }}>Paiement réussi !</Text>
      <Text style={{ color: C.sub, textAlign: "center", marginVertical: 12 }}>Votre abonnement Pro est activé. Profitez dès maintenant de toutes les fonctionnalités !</Text>
      <View style={{ alignSelf: "stretch" }}><Button label="Accéder à mon espace" onPress={() => nav.navigate("Main")} /></View>
    </View>
  );
}
