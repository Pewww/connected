import { View } from "react-native";
import { AuthForm } from "@/features/auth/ui/auth-form";
import { Screen } from "@/shared/ui/screen";
import { Text } from "@/shared/ui/text";

export function SignInScreen() {
  return (
    <Screen>
      <View className="flex-1 justify-center gap-8">
        <View className="gap-2">
          <Text variant="h2" className="border-b-0 pb-0 text-left">Connected</Text>
          <Text variant="muted">Sign in with your Better Auth account.</Text>
        </View>
        <AuthForm mode="sign-in" />
      </View>
    </Screen>
  );
}
