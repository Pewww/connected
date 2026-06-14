import { Redirect, Stack } from "expo-router";
import { ActivityIndicator, View } from "react-native";
import { useSession } from "@/features/auth/model/use-session";
import { useProfile } from "@/features/profile/model/use-profile";
import { CONNECTED_COLORS } from "@/shared/lib/theme";

export default function ProfileLayout() {
  const { loading, user } = useSession();
  const { loading: profileLoading, profile } = useProfile(user?.id);

  if (loading || (user && profileLoading)) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator color={CONNECTED_COLORS.ink} />
      </View>
    );
  }

  if (!user) {
    return <Redirect href="/(auth)/sign-in" />;
  }

  if (profile?.setupCompletedAt) {
    return <Redirect href="/" />;
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}
