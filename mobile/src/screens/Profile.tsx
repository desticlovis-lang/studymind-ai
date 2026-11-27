import React, { useState } from "react";
import { Alert, Text, TextInput, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { api } from "../api";
import { Avatar, Badge, Button, Card, Notice, Row, Screen, s } from "../components";
import { useApp } from "../state";
import { C } from "../theme";

export function Profile() {
  const { user, profile, changePhoto } = useApp();
  const nav = useNavigation<any>();
  return (
    <Screen title="Mon profil">
      <Card style={{ alignItems: "center", gap: 6 }}>
        <Avatar uri={profile.photoUri} name={user?.name ?? ""} size={96} onPress={changePhoto} />
        <Text style={{ fontSize: 20, fontWeight: "800", color: C.text }}>{user?.name}</Text>
        <Text style={{ color: C.sub }}>{user?.email}</Text>
        <Badge text={user?.plan === "pro" ? "👑 Abonné Pro" : "Compte gratuit"} tone={user?.plan === "pro" ? "ok" : "warn"} />
      </Card>
      <Card>
        <Row icon="person" label="Mes informations" onPress={() => nav.navigate("Account")} />
        <Row icon="key" label="Changer de mot de passe" onPress={() => nav.navigate("Account")} />
        <Row icon="ribbon" label="Mes abonnements" onPress={() => nav.navigate("Pro")} />
        <Row icon="stats-chart" label="Historique d'activité" onPress={() => nav.navigate("Stats")} />
        <Row icon="settings" label="Paramètres" onPress={() => nav.navigate("Settings")} />
      </Card>
    </Screen>
  );
}

export function Account() {
  const { user, refreshUser } = useApp();
  const [name, setName] = useState(user?.name ?? "");
  const [old, setOld] = useState(""); const [pw, setPw] = useState("");
  const [msg, setMsg] = useState(""); const [err, setErr] = useState("");
  const run = async (fn: () => Promise<any>, ok: string) => {
    setErr(""); setMsg("");
    try { await fn(); setMsg(ok); } catch (e: any) { setErr(e.message); }
  };
  return (
    <Screen title="Mes informations" back>
      <Card>
        <Text style={{ color: C.sub, fontWeight: "600" }}>Nom</Text>
        <TextInput style={s.input} value={name} onChangeText={setName} />
        <Button label="Enregistrer" onPress={() => run(async () => { await api.rename(name); await refreshUser(); }, "Nom mis à jour")} disabled={!name.trim()} />
      </Card>
      <Card>
        <Text style={{ color: C.sub, fontWeight: "600" }}>Changer de mot de passe</Text>
        <TextInput style={s.input} value={old} onChangeText={setOld} secureTextEntry placeholder="Mot de passe actuel" placeholderTextColor={C.sub} />
        <TextInput style={s.input} value={pw} onChangeText={setPw} secureTextEntry placeholder="Nouveau (8 caractères min.)" placeholderTextColor={C.sub} />
        <Button label="Modifier" onPress={() => run(async () => { await api.changePassword(old, pw); setOld(""); setPw(""); }, "Mot de passe modifié")} disabled={!old || !pw} />
      </Card>
      {msg !== "" && <Notice kind="info" text={msg} />}
      {err !== "" && <Notice text={err} />}
    </Screen>
  );
}

export function Settings() {
  const { signOut } = useApp();
  return (
    <Screen title="Paramètres" back>
      <Card>
        <Row icon="language" label="Langue" value="Français" />
        <Row icon="help-circle" label="Aide et support" onPress={() => Alert.alert("Aide et support", "Contactez-nous depuis le dépôt GitHub du projet.")} />
        <Row icon="information-circle" label="À propos de l'application" value="v1.2.0" />
      </Card>
      <Button label="Déconnexion" icon="log-out" variant="secondary" onPress={() => Alert.alert("Déconnexion", "Voulez-vous vous déconnecter ?", [{ text: "Annuler", style: "cancel" }, { text: "Se déconnecter", style: "destructive", onPress: signOut }])} />
    </Screen>
  );
}
