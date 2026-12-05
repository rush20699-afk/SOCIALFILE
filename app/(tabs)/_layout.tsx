import { MaterialIcons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { HapticTab } from "@/components/haptic-tab";
import { palette } from "@/components/socialfile-ui";

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const bottomPadding = Platform.OS === "web" ? 10 : Math.max(insets.bottom, 8);
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarButton: HapticTab,
        tabBarActiveTintColor: palette.ink,
        tabBarInactiveTintColor: palette.dim,
        tabBarStyle: { position: "absolute", left: 14, right: 14, bottom: Math.max(insets.bottom, 7), height: 68, paddingTop: 8, paddingBottom: bottomPadding, borderRadius: 22, borderWidth: 1, borderColor: "rgba(255,255,255,0.13)", backgroundColor: "rgba(28,27,53,0.96)", elevation: 8 },
        tabBarLabelStyle: { fontSize: 11, fontWeight: "700" },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Home", tabBarIcon: ({ color }) => <MaterialIcons name="home-filled" size={21} color={String(color)} /> }} />
      <Tabs.Screen name="library" options={{ title: "Library", tabBarIcon: ({ color }) => <MaterialIcons name="bookmark-border" size={21} color={String(color)} /> }} />
      <Tabs.Screen name="categories" options={{ title: "Shelves", tabBarIcon: ({ color }) => <MaterialIcons name="auto-stories" size={21} color={String(color)} /> }} />
    </Tabs>
  );
}
