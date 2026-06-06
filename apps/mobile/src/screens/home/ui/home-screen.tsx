import { ActivityIndicator, View } from "react-native";
import { router } from "expo-router";
import { useSession } from "@/features/auth/model/use-session";
import { Button } from "@/shared/ui/button";
import { Card, CardContent, CardDescription, CardTitle } from "@/shared/ui/card";
import { Screen } from "@/shared/ui/screen";
import { Text } from "@/shared/ui/text";

export function HomeScreen() {
  const session = useSession();

  if (session.loading) {
    return (
      <Screen>
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator />
        </View>
      </Screen>
    );
  }

  if (!session.user) {
    router.replace("/(auth)/sign-in");
    return null;
  }

  return (
    <Screen>
      <View className="gap-5">
        <View className="gap-1">
          <Text variant="h3">Home</Text>
          <Text variant="muted">{session.user.email ?? session.user.id}</Text>
        </View>
        <Card>
          <CardContent className="gap-2">
            <CardTitle>Better Auth connected</CardTitle>
            <CardDescription>
              The app session comes from Better Auth. Protected API requests send the session cookie to Hono routes.
            </CardDescription>
          </CardContent>
        </Card>
        <Button variant="secondary" onPress={session.signOut}>
          <Text>Sign out</Text>
        </Button>
      </View>
    </Screen>
  );
}
