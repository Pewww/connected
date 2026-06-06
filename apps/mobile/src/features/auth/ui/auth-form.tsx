import { useState } from "react";
import { ActivityIndicator, Alert, View } from "react-native";
import { Link, router } from "expo-router";
import { authClient } from "@/shared/api/auth-client";
import { Button } from "@/shared/ui/button";
import { Text } from "@/shared/ui/text";
import { TextField } from "@/shared/ui/text-field";

interface AuthFormProps {
  mode: "sign-in" | "sign-up";
}

export function AuthForm({ mode }: AuthFormProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const isSignUp = mode === "sign-up";

  async function submit() {
    setLoading(true);
    try {
      const result = isSignUp
        ? await authClient.signUp.email({ email, password, name })
        : await authClient.signIn.email({ email, password });

      const error = (result as { error?: { message?: string } }).error;
      if (error) {
        Alert.alert("Authentication failed", error.message ?? "Please try again.");
        return;
      }

      router.replace("/(tabs)");
    } catch (error) {
      Alert.alert("Authentication failed", error instanceof Error ? error.message : "Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <View className="gap-4">
      {isSignUp ? (
        <TextField label="Name" value={name} onChangeText={setName} placeholder="Jane Doe" />
      ) : null}
      <TextField
        label="Email"
        value={email}
        onChangeText={setEmail}
        placeholder="you@example.com"
        autoCapitalize="none"
        keyboardType="email-address"
      />
      <TextField
        label="Password"
        value={password}
        onChangeText={setPassword}
        placeholder="Password"
        secureTextEntry
        autoCapitalize="none"
      />
      <Button disabled={loading || !email || !password || (isSignUp && !name)} onPress={submit}>
        {loading ? <ActivityIndicator color="#fff" /> : <Text>{isSignUp ? "Create account" : "Sign in"}</Text>}
      </Button>
      <Text variant="muted" className="text-center">
        {isSignUp ? "Already have an account? " : "Need an account? "}
        <Link className="font-semibold text-accent" href={isSignUp ? "/(auth)/sign-in" : "/(auth)/sign-up"}>
          {isSignUp ? "Sign in" : "Sign up"}
        </Link>
      </Text>
    </View>
  );
}
