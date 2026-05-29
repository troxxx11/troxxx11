import { Tabs } from "expo-router";
import { ScanLine, FolderHeart, User, MoreHorizontal } from "lucide-react-native";
import { colors } from "@/src/theme";

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.white, borderTopColor: colors.border, paddingTop: 6, height: 64, paddingBottom: 10 },
        tabBarLabelStyle: { fontSize: 11, fontWeight: "600" },
      }}
    >
      <Tabs.Screen name="scan" options={{ title: "Scan", tabBarIcon: ({ color }) => <ScanLine color={color} size={22} /> }} />
      <Tabs.Screen name="nursery" options={{ title: "Nursery", tabBarIcon: ({ color }) => <FolderHeart color={color} size={22} /> }} />
      <Tabs.Screen name="profile" options={{ title: "Profile", tabBarIcon: ({ color }) => <User color={color} size={22} /> }} />
      <Tabs.Screen name="more" options={{ title: "More", tabBarIcon: ({ color }) => <MoreHorizontal color={color} size={22} /> }} />
    </Tabs>
  );
}
