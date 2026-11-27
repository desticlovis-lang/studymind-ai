import React, { createContext, useContext, useEffect, useState } from "react";
import { Alert } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { api, Doc, setToken, User } from "./api";
import { clearToken, loadProfile, loadToken, Profile, saveProfile, savePhoto, saveToken } from "./storage";
import { Level } from "./utils";

type Ctx = {
  ready: boolean; user: User | null; profile: Profile;
  signIn: (r: { token: string; user: User }) => Promise<void>; signOut: () => Promise<void>;
  refreshUser: () => Promise<void>; changePhoto: () => Promise<void>;
  doc: Doc | null; setDoc: (d: Doc) => void; level: Level; setLevel: (l: Level) => void;
};
const AppCtx = createContext<Ctx>(null as any);
export const useApp = () => useContext(AppCtx);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile>({ photoUri: null });
  const [doc, setDoc] = useState<Doc | null>(null);
  const [level, setLevel] = useState<Level>("intermédiaire");

  useEffect(() => {
    (async () => {
      const t = await loadToken();
      if (t) { setToken(t); try { setUser(await api.me()); } catch { setToken(null); await clearToken(); } }
      setReady(true);
    })();
  }, []);
  useEffect(() => { if (user) loadProfile(user.id).then(setProfile); }, [user?.id]);

  const signIn = async (r: { token: string; user: User }) => { setToken(r.token); await saveToken(r.token); setUser(await api.me()); };
  const signOut = async () => { try { await api.logout(); } catch {} setToken(null); await clearToken(); setUser(null); setDoc(null); };
  const refreshUser = async () => setUser(await api.me());
  const changePhoto = async () => {
    if (!user) return;
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return Alert.alert("Autorisation requise", "Autorisez l'accès aux photos pour choisir votre photo de profil.");
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: true, aspect: [1, 1], quality: 0.7 });
    if (r.canceled) return;
    const p = { photoUri: await savePhoto(r.assets[0].uri) };
    setProfile(p); await saveProfile(user.id, p);
  };

  return <AppCtx.Provider value={{ ready, user, profile, signIn, signOut, refreshUser, changePhoto, doc, setDoc, level, setLevel }}>{children}</AppCtx.Provider>;
}
