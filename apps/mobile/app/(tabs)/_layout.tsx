import { Tabs } from "expo-router";
import { Home, Images } from "lucide-react-native";

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: "#0f766e",
        tabBarInactiveTintColor: "#737373",
        headerShown: false
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarIcon: ({ color, size }) => <Home color={color} size={size} />
        }}
      />
      <Tabs.Screen
        name="images"
        options={{
          title: "Images",
          tabBarIcon: ({ color, size }) => <Images color={color} size={size} />
        }}
      />
    </Tabs>
  );
}
