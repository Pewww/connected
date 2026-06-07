import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Alert, View } from "react-native";
import { router } from "expo-router";
import { authClient } from "@/shared/api/auth-client";
import { CONNECTED_COLORS } from "@/shared/lib/theme";
import { Button } from "@/shared/ui/button";
import { Text } from "@/shared/ui/text";
import { TextField } from "@/shared/ui/text-field";

interface AuthFormProps {
  mode: "sign-in" | "sign-up";
}

const RESEND_WAIT_SECONDS = 60;
const OTP_LENGTH = 6;

export function AuthForm({ mode }: AuthFormProps) {
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<"email" | "otp">("email");
  const [loading, setLoading] = useState(false);
  const [resendSeconds, setResendSeconds] = useState(0);
  const [message, setMessage] = useState("");

  const isSignUp = mode === "sign-up";
  const normalizedEmail = useMemo(() => normalizeEmail(email), [email]);
  const isEmailValid = isValidEmail(normalizedEmail);
  const normalizedOtp = otp.replace(/\D/g, "").slice(0, OTP_LENGTH);
  const isOtpValid = normalizedOtp.length === OTP_LENGTH;
  const canResend = resendSeconds === 0;

  useEffect(() => {
    if (resendSeconds === 0) return;

    const timer = setTimeout(() => setResendSeconds((seconds) => Math.max(seconds - 1, 0)), 1000);
    return () => clearTimeout(timer);
  }, [resendSeconds]);

  async function sendCode() {
    if (!isEmailValid) return;

    setLoading(true);
    setMessage("");
    try {
      const result = await authClient.emailOtp.sendVerificationOtp({
        email: normalizedEmail,
        type: "sign-in"
      });

      const error = (result as { error?: { message?: string } }).error;
      if (error) {
        Alert.alert("Could not send code", mapAuthError(error.message));
        return;
      }

      setStep("otp");
      setResendSeconds(RESEND_WAIT_SECONDS);
      setMessage("Check your email for a 6-digit code. Use the newest code if you requested more than one.");
    } catch (error) {
      Alert.alert("Could not send code", error instanceof Error ? error.message : "Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function verifyCode() {
    if (!isOtpValid) return;

    setLoading(true);
    setMessage("");
    try {
      const result = await authClient.signIn.emailOtp({
        email: normalizedEmail,
        otp: normalizedOtp
      });

      const error = (result as { error?: { message?: string } }).error;
      if (error) {
        setMessage(mapAuthError(error.message));
        return;
      }

      router.replace("/");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function changeEmail(value: string) {
    setEmail(value);
    setStep("email");
    setOtp("");
    setMessage("");
    setResendSeconds(0);
  }

  function changeOtp(value: string) {
    setOtp(value.replace(/\D/g, "").slice(0, OTP_LENGTH));
    setMessage("");
  }

  return (
    <View className="gap-4">
      <TextField
        label="Email"
        value={email}
        onChangeText={changeEmail}
        placeholder="you@example.com"
        autoCapitalize="none"
        keyboardType="email-address"
      />
      {step === "otp" ? (
        <TextField
          label="Code"
          value={normalizedOtp}
          onChangeText={changeOtp}
          placeholder="123456"
          keyboardType="number-pad"
        />
      ) : null}
      {message ? (
        <Text variant="caption" className="text-center">
          {message}
        </Text>
      ) : null}
      {step === "email" ? (
        <Button disabled={loading || !isEmailValid} onPress={sendCode}>
          {loading ? <ActivityIndicator color={CONNECTED_COLORS.primaryForeground} /> : <Text>Send code</Text>}
        </Button>
      ) : (
        <View className="gap-3">
          <Button disabled={loading || !isOtpValid} onPress={verifyCode}>
            {loading ? <ActivityIndicator color={CONNECTED_COLORS.primaryForeground} /> : <Text>{isSignUp ? "Create account" : "Verify code"}</Text>}
          </Button>
          <Button variant="secondary" disabled={loading || !canResend} onPress={sendCode}>
            <Text>{canResend ? "Resend code" : `Resend in ${resendSeconds}s`}</Text>
          </Button>
        </View>
      )}
      <Text variant="caption" className="text-center">
        {isSignUp
          ? "Your account is created after your email code is verified."
          : "New accounts are created automatically after email verification."}
      </Text>
    </View>
  );
}

function normalizeEmail(value: string) {
  return value.trim().toLowerCase();
}

function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function mapAuthError(message?: string) {
  const normalized = message?.toLowerCase() ?? "";

  if (normalized.includes("expired")) return "That code expired. Request a new code.";
  if (normalized.includes("too_many_attempts") || normalized.includes("too many")) {
    return "Too many attempts. Request a new code.";
  }
  if (normalized.includes("invalid_otp") || normalized.includes("invalid otp") || normalized.includes("otp")) {
    return "That code does not match. Use the newest code.";
  }

  return message ?? "Please try again.";
}
