import React from "react";
import { ActivityIndicator, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { NavigationContainer } from "@react-navigation/native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { AppProvider, useApp } from "./src/state";
import { C } from "./src/theme";
import Welcome from "./src/screens/Welcome";
import { Login, Signup } from "./src/screens/Auth";
import Home from "./src/screens/Home";
import Documents from "./src/screens/Documents";
import DocDetail from "./src/screens/DocDetail";
import Assistant from "./src/screens/Assistant";
import Practice from "./src/screens/Practice";
import Planning from "./src/screens/Planning";
import Stats from "./src/screens/Stats";
import { Payment, Pro, Success } from "./src/screens/Billing";
import { Account, Profile, Settings } from "./src/screens/Profile";

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();
const ICONS: Record<string, [keyof typeof Ionicons.glyphMap, keyof typeof Ionicons.glyphMap]> = {
  Accueil: ["home", "home-outline"], Cours: ["library", "library-outline"], IA: ["chatbubbles", "chatbubbles-outline"],
  Planning: ["calendar", "calendar-outline"], Profil: ["person", "person-outline"],
};

function Tabs() {
  return (
    <Tab.Navigator screenOptions={({ route }) => ({
      headerShown: false, tabBarActiveTintColor: C.primary, tabBarInactiveTintColor: C.sub,
      tabBarLabelStyle: { fontWeight: "600", fontSize: 11 },
      tabBarIcon: ({ focused, color, size }) => <Ionicons name={ICONS[route.name][focused ? 0 : 1]} size={size} color={color} />,
    })}>
      <Tab.Screen name="Accueil" component={Home} />
      <Tab.Screen name="Cours" component={Documents} />
      <Tab.Screen name="IA" component={Assistant} />
      <Tab.Screen name="Planning" component={Planning} />
      <Tab.Screen name="Profil" component={Profile} />
    </Tab.Navigator>
  );
}

function Root() {
  const { ready, user } = useApp();
  if (!ready) return <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}><ActivityIndicator color={C.primary} /></View>;
  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {user ? (
          <>
            <Stack.Screen name="Main" component={Tabs} />
            <Stack.Screen name="DocDetail" component={DocDetail} />
            <Stack.Screen name="Practice" component={Practice} />
            <Stack.Screen name="Stats" component={Stats} />
            <Stack.Screen name="Pro" component={Pro} />
            <Stack.Screen name="Payment" component={Payment} />
            <Stack.Screen name="Success" component={Success} />
            <Stack.Screen name="Account" component={Account} />
            <Stack.Screen name="Settings" component={Settings} />
          </>
        ) : (
          <>
            <Stack.Screen name="Welcome" component={Welcome} />
            <Stack.Screen name="Login" component={Login} />
            <Stack.Screen name="Signup" component={Signup} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <StatusBar style="auto" />
        <Root />
      </AppProvider>
    </SafeAreaProvider>
  );
}
