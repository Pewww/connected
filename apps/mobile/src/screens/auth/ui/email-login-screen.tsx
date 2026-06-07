import { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { ArrowLeft, Check, CircleHelp, Mail, RotateCw } from "lucide-react-native";
import { router } from "expo-router";
import { useSession } from "@/features/auth/model/use-session";
import { authClient } from "@/shared/api/auth-client";
import { CONNECTED_COLORS } from "@/shared/lib/theme";
import { cn } from "@/shared/lib/utils";
import { Screen } from "@/shared/ui/screen";
import { Text } from "@/shared/ui/text";

const OTP_LENGTH = 6;
const RESEND_WAIT_SECONDS = 60;

type LoginStep = "start" | "email" | "code";
type CodeDeliveryState = "sent" | "resent";

export function EmailLoginScreen() {
  const { refresh } = useSession();
  const [step, setStep] = useState<LoginStep>("start");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [resendSeconds, setResendSeconds] = useState(0);
  const [codeDeliveryState, setCodeDeliveryState] = useState<CodeDeliveryState>("sent");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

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

  async function sendCode(options?: { resent?: boolean }) {
    if (!isEmailValid || loading) return;

    setLoading(true);
    setError("");
    setNotice("");

    try {
      const result = await authClient.emailOtp.sendVerificationOtp({
        email: normalizedEmail,
        type: "sign-in"
      });

      const authError = getAuthError(result);
      if (authError) {
        setError(mapAuthError(authError));
        return;
      }

      setStep("code");
      setOtp("");
      setResendSeconds(RESEND_WAIT_SECONDS);
      setCodeDeliveryState(options?.resent ? "resent" : "sent");
      setNotice(
        options?.resent
          ? "We sent a fresh code. Only the newest code will work."
          : "Check your inbox. If you resend, only the newest code will work."
      );
    } catch (sendError) {
      setError(sendError instanceof Error ? sendError.message : "Could not send a code. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function verifyCode() {
    if (!isOtpValid || loading) return;

    setLoading(true);
    setError("");
    setNotice("");

    try {
      const result = await authClient.signIn.emailOtp({
        email: normalizedEmail,
        otp: normalizedOtp
      });

      const authError = getAuthError(result);
      if (authError) {
        setError(mapAuthError(authError));
        return;
      }

      await refresh();
      router.replace("/");
    } catch (verifyError) {
      setError(verifyError instanceof Error ? verifyError.message : "Could not verify that code. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function changeEmail(value: string) {
    setEmail(value);
    setOtp("");
    setNotice("");
    setError("");
  }

  function changeOtp(value: string) {
    setOtp(value.replace(/\D/g, "").slice(0, OTP_LENGTH));
    setError("");
  }

  function goToEmailStep() {
    setStep("email");
    setNotice("");
    setError("");
  }

  function goBack() {
    if (step === "code") {
      setStep("email");
      setOtp("");
      setNotice("");
      setError("");
      return;
    }

    setStep("start");
    setNotice("");
    setError("");
  }

  const action = getActionState({
    isEmailValid,
    isOtpValid,
    loading,
    step
  });

  return (
    <Screen contentClassName="px-0 pb-0 pt-0">
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === "ios" ? "padding" : undefined}>
        {step === "start" ? null : (
          <AuthTopBar
            subtitle={getTopBarSubtitle({ codeDeliveryState, error, step })}
            title={step === "email" ? "Step 1 of 2" : "Step 2 of 2"}
            onBack={goBack}
          />
        )}

        <ScrollView
          className="flex-1"
          contentContainerClassName={cn("grow px-5", step === "start" ? "pb-5 pt-5" : "pb-6 pt-3")}
          keyboardShouldPersistTaps="handled"
        >
          {step === "start" ? (
            <StartStep />
          ) : step === "email" ? (
            <EmailStep email={email} error={error} isEmailValid={isEmailValid} onChangeEmail={changeEmail} onSendCode={() => sendCode()} />
          ) : (
            <CodeStep
              canResend={canResend}
              email={normalizedEmail}
              error={error}
              loading={loading}
              notice={notice}
              otp={normalizedOtp}
              resendSeconds={resendSeconds}
              onChangeOtp={changeOtp}
              onResend={() => sendCode({ resent: true })}
              onVerify={verifyCode}
            />
          )}
        </ScrollView>

        <BottomAuthAction disabled={action.disabled} label={action.label} loading={loading} onPress={step === "code" ? verifyCode : step === "email" ? () => sendCode() : goToEmailStep} />
      </KeyboardAvoidingView>
    </Screen>
  );
}

function StartStep() {
  return (
    <View className="min-h-full justify-between gap-8">
      <View className="gap-8 pt-3">
        <AuthBrandMark />
        <View className="gap-4">
          <Text className="text-[46px] font-semibold leading-[52px] text-foreground">Connected</Text>
          <Text className="text-[22px] font-semibold leading-7 text-foreground">A calendar for every relationship</Text>
          <Text className="text-base leading-6 text-muted-foreground">Start with people, then the calendar.</Text>
        </View>
      </View>

      <LoginHero />

      <View className="gap-3 pb-2">
        <Text className="text-center text-xs leading-5 text-muted-foreground">
          Sign in or create an account with one email code.
        </Text>
        <View className="flex-row justify-center gap-5">
          <TouchLink label="Terms" />
          <TouchLink label="Privacy" />
          <TouchLink label="Help" />
        </View>
      </View>
    </View>
  );
}

interface EmailStepProps {
  email: string;
  error: string;
  isEmailValid: boolean;
  onChangeEmail: (value: string) => void;
  onSendCode: () => void;
}

function EmailStep({ email, error, isEmailValid, onChangeEmail, onSendCode }: EmailStepProps) {
  return (
    <View className="min-h-full justify-center gap-8 py-5">
      <View className="gap-3">
        <Text className="text-[32px] font-semibold leading-10 text-foreground">Enter your email</Text>
        <Text className="text-base leading-6 text-muted-foreground">Enter the email you want to use.</Text>
      </View>

      <AuthInputCard>
        <View className="gap-3">
          <Text className="text-sm font-semibold leading-none text-foreground">Email address</Text>
          <View
            className={cn(
              "min-h-16 flex-row items-center rounded-[24px] border bg-background px-4",
              error ? "border-destructive" : isEmailValid ? "border-sage" : "border-input"
            )}
          >
            <Mail size={19} color={isEmailValid ? CONNECTED_COLORS.sage : CONNECTED_COLORS.muted} />
            <TextInput
              autoCapitalize="none"
              autoComplete="email"
              className="min-w-0 flex-1 px-3 text-base font-medium text-foreground outline-none"
              keyboardType="email-address"
              onChangeText={onChangeEmail}
              onSubmitEditing={onSendCode}
              placeholder="you@example.com"
              placeholderTextColor={CONNECTED_COLORS.muted}
              returnKeyType="send"
              textContentType="emailAddress"
              value={email}
            />
            {isEmailValid ? (
              <View className="h-7 w-7 items-center justify-center rounded-full bg-sage">
                <Check size={15} color={CONNECTED_COLORS.white} />
              </View>
            ) : null}
          </View>
          {error ? (
            <InlineMessage tone="error" message={error} />
          ) : (
            <Text className={cn("text-xs leading-5", isEmailValid ? "text-sage" : "text-muted-foreground")}>
              {isEmailValid ? "Email looks good." : "We will send a 6 digit verification code."}
            </Text>
          )}
        </View>
      </AuthInputCard>
    </View>
  );
}

interface CodeStepProps {
  canResend: boolean;
  email: string;
  error: string;
  loading: boolean;
  notice: string;
  otp: string;
  resendSeconds: number;
  onChangeOtp: (value: string) => void;
  onResend: () => void;
  onVerify: () => void;
}

function CodeStep({
  canResend,
  email,
  error,
  loading,
  notice,
  otp,
  resendSeconds,
  onChangeOtp,
  onResend,
  onVerify
}: CodeStepProps) {
  return (
    <View className="min-h-full justify-center gap-6 py-5">
      <View className="gap-3">
        <Text className="text-[32px] font-semibold leading-10 text-foreground">Enter the code</Text>
        <Text className="text-base leading-6 text-muted-foreground">We sent a 6 digit code to {email}.</Text>
      </View>

      <AuthInputCard>
        <OtpBoxes disabled={loading} hasError={Boolean(error)} value={otp} onChangeText={onChangeOtp} onSubmit={onVerify} />
        {error ? <InlineMessage tone="error" message={error} /> : null}
        {notice ? <InlineMessage tone="notice" message={notice} /> : null}
      </AuthInputCard>

      <ResendCard canResend={canResend} disabled={loading} resendSeconds={resendSeconds} onResend={onResend} />
    </View>
  );
}

interface AuthTopBarProps {
  subtitle: string;
  title: string;
  onBack: () => void;
}

function AuthTopBar({ subtitle, title, onBack }: AuthTopBarProps) {
  return (
    <View className="flex-row items-center justify-between gap-3 px-5 pb-2 pt-4">
      <Pressable className="h-10 w-10 items-center justify-center rounded-full bg-card shadow-sm shadow-walnut/10" onPress={onBack} role="button">
        <ArrowLeft size={20} color={CONNECTED_COLORS.ink} />
      </Pressable>

      <View className="min-w-0 flex-1 items-center">
        <View className="max-w-full rounded-full border border-border bg-card px-4 py-2 shadow-sm shadow-walnut/10">
          <Text className="text-center text-xs font-semibold leading-4 text-foreground">{title}</Text>
          <Text className="text-center text-[11px] font-medium leading-4 text-muted-foreground">{subtitle}</Text>
        </View>
      </View>

      <Pressable className="h-10 w-10 items-center justify-center rounded-full bg-card shadow-sm shadow-walnut/10" onPress={() => undefined} role="button">
        <CircleHelp size={20} color={CONNECTED_COLORS.ink} />
      </Pressable>
    </View>
  );
}

function AuthBrandMark() {
  return (
    <View className="h-[86px] w-[86px] overflow-hidden rounded-[28px] bg-primary shadow-lg shadow-walnut/20">
      <LinearGradient
        colors={[CONNECTED_COLORS.ink, CONNECTED_COLORS.walnut, CONNECTED_COLORS.clay]}
        end={{ x: 1, y: 1 }}
        start={{ x: 0, y: 0 }}
        style={{ flex: 1 }}
      >
        <View className="absolute bottom-[-22px] left-[-12px] h-20 w-20 rounded-full bg-primary-foreground/95" />
        <View className="absolute right-3 top-3 h-7 w-7 rounded-full bg-amber" />
        <View className="absolute bottom-4 right-4 h-9 w-9 rounded-full bg-sage" />
      </LinearGradient>
    </View>
  );
}

function LoginHero() {
  return (
    <View className="h-[310px] overflow-hidden rounded-[34px] border border-border bg-card shadow-md shadow-walnut/10">
      <LinearGradient
        colors={[CONNECTED_COLORS.cream, CONNECTED_COLORS.paper, CONNECTED_COLORS.secondary]}
        end={{ x: 1, y: 1 }}
        start={{ x: 0, y: 0 }}
        style={{ flex: 1 }}
      >
        <LinearGradient
          colors={[CONNECTED_COLORS.clay, CONNECTED_COLORS.amber]}
          end={{ x: 1, y: 0 }}
          start={{ x: 0, y: 1 }}
          style={{
            borderRadius: 36,
            height: 148,
            left: -20,
            position: "absolute",
            top: 34,
            transform: [{ rotate: "-18deg" }],
            width: 260
          }}
        />
        <LinearGradient
          colors={[CONNECTED_COLORS.blue, CONNECTED_COLORS.sage]}
          end={{ x: 1, y: 1 }}
          start={{ x: 0, y: 0 }}
          style={{
            borderRadius: 34,
            height: 136,
            position: "absolute",
            right: -34,
            top: 106,
            transform: [{ rotate: "-18deg" }],
            width: 250
          }}
        />
        <View className="absolute bottom-8 left-7 right-7 gap-3">
          <View className="flex-row items-center gap-2">
            <MiniAvatar initials="M" color={CONNECTED_COLORS.clay} />
            <MiniAvatar initials="J" color={CONNECTED_COLORS.sage} />
            <MiniAvatar initials="A" color={CONNECTED_COLORS.blue} />
          </View>
          <View className="rounded-[28px] bg-white/90 p-4 shadow-sm shadow-walnut/10">
            <View className="mb-4 h-3 w-24 rounded-full bg-secondary" />
            <View className="gap-2">
              <HeroLine width="86%" />
              <HeroLine width="68%" />
              <HeroLine width="76%" tone="accent" />
            </View>
          </View>
        </View>
      </LinearGradient>
    </View>
  );
}

function AuthInputCard({ children }: { children: React.ReactNode }) {
  return <View className="gap-4 rounded-[30px] border border-border bg-card p-5 shadow-md shadow-walnut/10">{children}</View>;
}

interface OtpBoxesProps {
  disabled: boolean;
  hasError: boolean;
  value: string;
  onChangeText: (value: string) => void;
  onSubmit: () => void;
}

function OtpBoxes({ disabled, hasError, value, onChangeText, onSubmit }: OtpBoxesProps) {
  const inputRef = useRef<TextInput>(null);
  const digits = Array.from({ length: OTP_LENGTH }, (_, index) => value[index] ?? "");

  return (
    <Pressable className="gap-3" disabled={disabled} onPress={() => inputRef.current?.focus()} role="button">
      <Text className="text-sm font-semibold leading-none text-foreground">Verification code</Text>
      <TextInput
        ref={inputRef}
        autoComplete="one-time-code"
        caretHidden
        className="absolute h-1 w-1 opacity-0"
        editable={!disabled}
        keyboardType="number-pad"
        maxLength={OTP_LENGTH}
        onChangeText={onChangeText}
        onSubmitEditing={onSubmit}
        textContentType="oneTimeCode"
        value={value}
      />
      <View className="flex-row gap-2">
        {digits.map((digit, index) => (
          <View
            key={index}
            className={cn(
              "h-14 min-w-0 flex-1 items-center justify-center rounded-[18px] border bg-background",
              hasError ? "border-destructive" : digit ? "border-primary" : "border-input"
            )}
          >
            <Text className="text-xl font-semibold leading-6 text-foreground">{digit}</Text>
          </View>
        ))}
      </View>
    </Pressable>
  );
}

interface ResendCardProps {
  canResend: boolean;
  disabled: boolean;
  resendSeconds: number;
  onResend: () => void;
}

function ResendCard({ canResend, disabled, resendSeconds, onResend }: ResendCardProps) {
  const isDisabled = disabled || !canResend;

  return (
    <View className="rounded-[28px] border border-border bg-secondary p-4">
      <View className="flex-row items-center justify-between gap-4">
        <View className="min-w-0 flex-1 gap-1">
          <Text className="text-sm font-semibold leading-5 text-foreground">Need a new code?</Text>
          <Text className="text-xs leading-5 text-muted-foreground">Use the newest code after resending.</Text>
        </View>
        <Pressable
          className={cn(
            "h-10 min-w-[92px] flex-row items-center justify-center gap-2 rounded-full px-4",
            isDisabled ? "bg-background/60 opacity-60" : "bg-card"
          )}
          disabled={isDisabled}
          onPress={onResend}
          role="button"
        >
          <RotateCw size={15} color={CONNECTED_COLORS.ink} />
          <Text className="text-sm font-semibold leading-none text-foreground">{canResend ? "Resend" : `${resendSeconds}s`}</Text>
        </Pressable>
      </View>
    </View>
  );
}

interface BottomAuthActionProps {
  disabled: boolean;
  label: string;
  loading: boolean;
  onPress: () => void;
}

function BottomAuthAction({ disabled, label, loading, onPress }: BottomAuthActionProps) {
  return (
    <View className="border-t border-border bg-background px-5 pb-5 pt-3">
      <Pressable
        className={cn(
          "h-14 flex-row items-center justify-center rounded-full px-6 shadow-md shadow-walnut/15",
          disabled ? "bg-secondary" : "bg-primary"
        )}
        disabled={disabled}
        onPress={onPress}
        role="button"
      >
        {loading ? (
          <ActivityIndicator color={disabled ? CONNECTED_COLORS.muted : CONNECTED_COLORS.primaryForeground} />
        ) : (
          <Text className={cn("text-base font-semibold leading-none", disabled ? "text-muted-foreground" : "text-primary-foreground")}>
            {label}
          </Text>
        )}
      </Pressable>
    </View>
  );
}

function InlineMessage({ message, tone }: { message: string; tone: "error" | "notice" }) {
  return (
    <View className={cn("rounded-[18px] px-3 py-2", tone === "error" ? "bg-destructive/10" : "bg-secondary")}>
      <Text className={cn("text-xs font-medium leading-5", tone === "error" ? "text-destructive" : "text-muted-foreground")}>
        {message}
      </Text>
    </View>
  );
}

function MiniAvatar({ color, initials }: { color: string; initials: string }) {
  return (
    <View className="h-10 w-10 items-center justify-center rounded-full border-2 border-card" style={{ backgroundColor: color }}>
      <Text className="text-sm font-semibold leading-none text-primary-foreground">{initials}</Text>
    </View>
  );
}

function HeroLine({ tone, width }: { tone?: "accent"; width: `${number}%` }) {
  return <View className={cn("h-3 rounded-full", tone === "accent" ? "bg-clay/40" : "bg-secondary")} style={{ width }} />;
}

function TouchLink({ label }: { label: string }) {
  return (
    <Pressable className="min-h-8 justify-center" onPress={() => undefined} role="button">
      <Text className="text-xs font-semibold leading-5 text-accent">{label}</Text>
    </Pressable>
  );
}

function getActionState({
  isEmailValid,
  isOtpValid,
  loading,
  step
}: {
  isEmailValid: boolean;
  isOtpValid: boolean;
  loading: boolean;
  step: LoginStep;
}) {
  if (step === "start") {
    return { disabled: loading, label: "Start with email" };
  }

  if (step === "email") {
    return { disabled: loading || !isEmailValid, label: "Send code" };
  }

  return { disabled: loading || !isOtpValid, label: "Verify code" };
}

function getTopBarSubtitle({
  codeDeliveryState,
  error,
  step
}: {
  codeDeliveryState: CodeDeliveryState;
  error: string;
  step: LoginStep;
}) {
  if (step === "email") return "Enter the email you want to use.";
  if (error) return "Review code";
  return codeDeliveryState === "resent" ? "New code sent" : "Code sent";
}

function normalizeEmail(value: string) {
  return value.trim().toLowerCase();
}

function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function getAuthError(result: unknown) {
  return (result as { error?: { message?: string } }).error?.message;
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
