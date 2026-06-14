import { Redirect, Tabs } from "expo-router";
import { ActivityIndicator, View } from "react-native";
import { useSession } from "@/features/auth/model/use-session";
import { useProfile } from "@/features/profile/model/use-profile";
import { useRooms } from "@/features/rooms/model/use-rooms";
import { CONNECTED_COLORS } from "@/shared/lib/theme";
import { AppTabBar } from "@/shared/ui/app-tab-bar";
import { Button } from "@/shared/ui/button";
import { Text } from "@/shared/ui/text";

export default function AppLayout() {
  const { loading, user } = useSession();
  const { loading: profileLoading, profile } = useProfile(user?.id);
  const profileCompleted = Boolean(profile?.setupCompletedAt);
  const { error: roomsError, loading: roomsLoading, refresh: refreshRooms, rooms } = useRooms(
    user?.id,
    profileCompleted
  );

  if (loading || (user && profileLoading) || (user && profileCompleted && roomsLoading)) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator color={CONNECTED_COLORS.ink} />
      </View>
    );
  }

  if (!user) {
    return <Redirect href="/(auth)/sign-in" />;
  }

  if (!profile?.setupCompletedAt) {
    return <Redirect href={"/setup" as never} />;
  }

  if (roomsError) {
    return <RoomsRetry message={roomsError} onRetry={refreshRooms} />;
  }

  if (rooms.length === 0) {
    return <Redirect href={"/first-connect" as never} />;
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: CONNECTED_COLORS.paper }
      }}
      tabBar={(props) => <AppTabBar {...props} />}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="rooms" />
      <Tabs.Screen name="memories" />
      <Tabs.Screen name="me" />
      <Tabs.Screen name="images" options={{ href: null }} />
    </Tabs>
  );
}

function RoomsRetry({ message, onRetry }: { message: string; onRetry: () => Promise<void> }) {
  return (
    <View className="flex-1 justify-center gap-4 bg-background px-6">
      <View className="gap-2 rounded-[28px] border border-border bg-card p-5 shadow-sm shadow-walnut/10">
        <Text className="text-xl font-semibold leading-6 text-foreground">Rooms could not load.</Text>
        <Text className="text-sm font-semibold leading-5 text-muted-foreground">{message}</Text>
      </View>
      <Button onPress={onRetry}>
        <Text>Try again</Text>
      </Button>
    </View>
  );
}
