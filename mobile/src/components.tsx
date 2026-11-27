import React from "react";
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View, ViewStyle } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { C, R, shadow } from "./theme";
import { initials } from "./utils";

type Icon = keyof typeof Ionicons.glyphMap;

export function Screen({ title, subtitle, children, back }: { title: string; subtitle?: string; children: React.ReactNode; back?: boolean }) {
  const insets = useSafeAreaInsets();
  const nav = useNavigation<any>();
  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ padding: 20, paddingTop: insets.top + 16, paddingBottom: 40 }}>
      {back && <Pressable onPress={() => nav.goBack()} hitSlop={12} style={{ marginBottom: 8 }}><Ionicons name="chevron-back" size={26} color={C.primary} /></Pressable>}
      <Text style={s.title}>{title}</Text>
      {subtitle ? <Text style={s.subtitle}>{subtitle}</Text> : null}
      {children}
    </ScrollView>
  );
}

export const Card = ({ children, style }: { children: React.ReactNode; style?: ViewStyle }) => (
  <View style={[s.card, style]}>{children}</View>
);
export const SectionTitle = ({ text }: { text: string }) => <Text style={s.section}>{text}</Text>;

export function Button({ label, onPress, variant = "primary", icon, loading, disabled }: {
  label: string; onPress: () => void; variant?: "primary" | "secondary"; icon?: Icon; loading?: boolean; disabled?: boolean;
}) {
  const primary = variant === "primary";
  const fg = primary ? "#fff" : C.primary;
  return (
    <Pressable onPress={onPress} disabled={disabled || loading}
      style={({ pressed }) => [s.btn, primary ? s.btnP : s.btnS, (disabled || loading) && { opacity: 0.5 }, pressed && { opacity: 0.8 }]}>
      {loading ? <ActivityIndicator color={fg} /> : icon ? <Ionicons name={icon} size={18} color={fg} /> : null}
      <Text style={[s.btnT, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

export const Chip = ({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) => (
  <Pressable onPress={onPress} style={[s.chip, active && s.chipOn]}>
    <Text style={[s.chipT, active && { color: "#fff" }]}>{label}</Text>
  </Pressable>
);

export function Segmented({ options, value, onChange }: { options: string[]; value: string; onChange: (v: string) => void }) {
  return (
    <View style={s.seg}>
      {options.map((o) => (
        <Pressable key={o} onPress={() => onChange(o)} style={[s.segItem, value === o && s.segOn]}>
          <Text style={[s.segT, value === o && { color: C.primary }]}>{o}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function Avatar({ uri, name, size = 84, onPress }: { uri: string | null; name: string; size?: number; onPress?: () => void }) {
  const ini = initials(name);
  return (
    <Pressable onPress={onPress} accessibilityLabel="Changer la photo de profil">
      <View style={[s.avatar, { width: size, height: size, borderRadius: size / 2 }]}>
        {uri ? <Image source={{ uri }} style={{ width: size, height: size }} />
          : ini ? <Text style={{ color: C.primary, fontSize: size / 2.6, fontWeight: "700" }}>{ini}</Text>
          : <Ionicons name="person" size={size / 2} color={C.primary} />}
      </View>
      {onPress && <View style={s.cam}><Ionicons name="camera" size={14} color="#fff" /></View>}
    </Pressable>
  );
}

export const Stat = ({ icon, label, value }: { icon: Icon; label: string; value: string }) => (
  <View style={{ flex: 1, alignItems: "center", gap: 4 }}>
    <Ionicons name={icon} size={22} color={C.primary} />
    <Text style={s.statV}>{value}</Text>
    <Text style={s.statL}>{label}</Text>
  </View>
);

export function Notice({ kind = "error", text }: { kind?: "error" | "info"; text: string }) {
  const err = kind === "error";
  return (
    <View style={[s.notice, { backgroundColor: err ? C.badSoft : C.primarySoft }]}>
      <Ionicons name={err ? "alert-circle" : "information-circle"} size={18} color={err ? C.bad : C.primary} />
      <Text style={{ flex: 1, color: err ? C.bad : C.primaryDark }}>{text}</Text>
    </View>
  );
}
export const Loading = ({ text }: { text: string }) => (
  <View style={{ alignItems: "center", padding: 24, gap: 8 }}>
    <ActivityIndicator color={C.primary} /><Text style={{ color: C.sub }}>{text}</Text>
  </View>
);
export const NeedDoc = () => <Notice kind="info" text="Sélectionnez d'abord un cours dans l'onglet « Cours »." />;

export const Badge = ({ text, tone }: { text: string; tone: "ok" | "warn" | "bad" }) => {
  const bg = { ok: C.okSoft, warn: C.warnSoft, bad: C.badSoft }[tone];
  const fg = { ok: C.ok, warn: C.warn, bad: C.bad }[tone];
  return <View style={{ backgroundColor: bg, borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4, alignSelf: "flex-start" }}>
    <Text style={{ color: fg, fontWeight: "700", fontSize: 12 }}>{text}</Text></View>;
};

export const Row = ({ icon, label, value, onPress, danger }: { icon: Icon; label: string; value?: string; onPress?: () => void; danger?: boolean }) => (
  <Pressable onPress={onPress} style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 14 }}>
    <Ionicons name={icon} size={22} color={danger ? C.bad : C.primary} />
    <Text style={{ flex: 1, fontSize: 15, fontWeight: "600", color: danger ? C.bad : C.text }}>{label}</Text>
    {value ? <Text style={{ color: C.sub }}>{value}</Text> : null}
    {onPress && !danger ? <Ionicons name="chevron-forward" size={18} color={C.sub} /> : null}
  </Pressable>
);

export const Bar = ({ label, pct }: { label: string; pct: number }) => (
  <View style={{ marginVertical: 6 }}>
    <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
      <Text style={{ color: C.text, fontWeight: "600" }}>{label}</Text><Text style={{ color: C.sub }}>{pct}%</Text>
    </View>
    <View style={{ height: 10, backgroundColor: C.border, borderRadius: 99, marginTop: 4 }}>
      <View style={{ height: 10, width: `${Math.max(2, pct)}%`, backgroundColor: pct >= 70 ? C.ok : pct >= 40 ? C.warn : C.bad, borderRadius: 99 }} />
    </View>
  </View>
);

export const Ring = ({ pct }: { pct: number }) => (
  <View style={{ alignSelf: "center", width: 150, height: 150, borderRadius: 75, borderWidth: 14, alignItems: "center", justifyContent: "center",
    borderColor: pct >= 70 ? C.ok : pct >= 40 ? C.warn : C.bad, marginVertical: 12 }}>
    <Text style={{ fontSize: 34, fontWeight: "800", color: C.text }}>{pct}%</Text>
    <Text style={{ color: C.sub, fontSize: 12 }}>Moyenne générale</Text>
  </View>
);

export const s = StyleSheet.create({
  title: { fontSize: 28, fontWeight: "800", color: C.text },
  subtitle: { color: C.sub, marginTop: 2, marginBottom: 12, fontSize: 15 },
  section: { fontSize: 16, fontWeight: "700", color: C.text, marginTop: 20, marginBottom: 8 },
  card: { backgroundColor: C.card, borderRadius: R.lg, padding: 16, marginVertical: 6, ...shadow },
  btn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 13, paddingHorizontal: 16, borderRadius: R.md, marginVertical: 6 },
  btnP: { backgroundColor: C.primary },
  btnS: { backgroundColor: C.primarySoft },
  btnT: { fontWeight: "700", fontSize: 15 },
  chip: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 99, backgroundColor: C.card, borderWidth: 1, borderColor: C.border },
  chipOn: { backgroundColor: C.primary, borderColor: C.primary },
  chipT: { color: C.text, fontWeight: "600" },
  seg: { flexDirection: "row", backgroundColor: "#e8ecf4", borderRadius: R.md, padding: 4, marginVertical: 10 },
  segItem: { flex: 1, paddingVertical: 9, alignItems: "center", borderRadius: R.sm },
  segOn: { backgroundColor: "#fff", ...shadow },
  segT: { fontWeight: "700", color: C.sub },
  avatar: { backgroundColor: C.primarySoft, alignItems: "center", justifyContent: "center", overflow: "hidden", borderWidth: 3, borderColor: "#fff" },
  cam: { position: "absolute", right: 0, bottom: 0, backgroundColor: C.primaryDark, borderRadius: 99, padding: 6, borderWidth: 2, borderColor: "#fff" },
  statV: { fontSize: 22, fontWeight: "800", color: C.text },
  statL: { fontSize: 12, color: C.sub },
  notice: { flexDirection: "row", gap: 8, padding: 12, borderRadius: R.md, marginVertical: 6, alignItems: "center" },
  input: { backgroundColor: "#fff", borderWidth: 1, borderColor: C.border, borderRadius: R.md, padding: 12, fontSize: 15, color: C.text, marginVertical: 6 },
});
