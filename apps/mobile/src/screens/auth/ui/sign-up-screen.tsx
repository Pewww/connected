import { View } from "react-native";
import { AuthForm } from "@/features/auth/ui/auth-form";
import { Screen } from "@/shared/ui/screen";
import { Text } from "@/shared/ui/text";

export function SignUpScreen() {
  return (
    <Screen>
      <View className="flex-1 justify-center gap-8">
        <View className="gap-2">
          <Text variant="h2" className="border-b-0 pb-0 text-left">Create account</Text>
          <Text variant="muted">Your account is managed by Better Auth.</Text>
        </View>
        <AuthForm mode="sign-up" />
      </View>
    </Screen>
  );
}
