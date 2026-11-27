import AsyncStorage from "@react-native-async-storage/async-storage";
import * as FileSystem from "expo-file-system";
import * as SecureStore from "expo-secure-store";

export type Profile = { photoUri: string | null };
const key = (uid: number) => `studymind.profile.${uid}`;

export async function loadProfile(uid: number): Promise<Profile> {
  try { const raw = await AsyncStorage.getItem(key(uid)); if (raw) return { photoUri: null, ...JSON.parse(raw) }; } catch {}
  return { photoUri: null };
}
export const saveProfile = (uid: number, p: Profile) => AsyncStorage.setItem(key(uid), JSON.stringify(p));

/** Copie la photo choisie dans le stockage de l'app pour qu'elle survive au cache. */
export async function savePhoto(src: string): Promise<string> {
  const dest = `${FileSystem.documentDirectory}avatar-${Date.now()}.jpg`;
  await FileSystem.copyAsync({ from: src, to: dest });
  return dest;
}

export const loadToken = () => SecureStore.getItemAsync("studymind.token");
export const saveToken = (t: string) => SecureStore.setItemAsync("studymind.token", t);
export const clearToken = () => SecureStore.deleteItemAsync("studymind.token");
