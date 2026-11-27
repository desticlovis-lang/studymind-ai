import React from "react";
import { Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { Button } from "../components";
import { C } from "../theme";

export default function Welcome() {
  const nav = useNavigation<any>();
  return (
    <View style={{ flex: 1, backgroundColor: C.primaryDark, padding: 28, justifyContent: "center" }}>
      <View style={{ alignItems: "center", marginBottom: 48 }}>
        <Ionicons name="school" size={88} color="#fff" />
        <Text style={{ color: "#fff", fontSize: 38, fontWeight: "800", marginTop: 12 }}>StudyMind AI</Text>
        <Text style={{ color: "#c7d2fe", fontSize: 17, textAlign: "center", marginTop: 10 }}>Votre assistant intelligent pour réussir vos études</Text>
        <Text style={{ color: "#fff", marginTop: 24, fontWeight: "600" }}>Apprenez · Révisez · Réussissez</Text>
      </View>
      <Button label="Commencer" onPress={() => nav.navigate("Signup")} />
      <Button label="Se connecter" variant="secondary" onPress={() => nav.navigate("Login")} />
    </View>
  );
}
