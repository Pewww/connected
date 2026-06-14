import "../global.css";
import { Stack } from "expo-router";
import { PortalHost } from "@rn-primitives/portal";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { AppProvider } from "@/shared/providers/app-provider";
import { CONNECTED_COLORS } from "@/shared/lib/theme";

export default function RootLayout() {
  return (
    <GestureHandlerRootView className="flex-1">
      <AppProvider>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(profile)" />
          <Stack.Screen name="(onboarding)" />
        </Stack>
        <PortalHost />
        <StatusBar style="dark" backgroundColor={CONNECTED_COLORS.paper} />
      </AppProvider>
    </GestureHandlerRootView>
  );
}
