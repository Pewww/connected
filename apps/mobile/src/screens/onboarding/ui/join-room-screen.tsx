import { useMemo, useRef, useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, TextInput, View } from "react-native";
import { router } from "expo-router";
import { ArrowLeft, CircleHelp, KeyRound } from "lucide-react-native";
import { joinRoom } from "@/features/rooms/model/room-api";
import { CONNECTED_COLORS } from "@/shared/lib/theme";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { BottomActionArea, BrandMark, IconButton, StatusLabel } from "@/shared/ui/foundation";
import { Screen } from "@/shared/ui/screen";
import { Text } from "@/shared/ui/text";

export function JoinRoomScreen() {
  const inputRef = useRef<TextInput>(null);
  const [code, setCode] = useState("");
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState("");
  const normalizedCode = normalizeInviteCode(code);
  const canSubmit = normalizedCode.length === 8 && !joining;
  const cells = useMemo(() => Array.from({ length: 8 }, (_, index) => normalizedCode[index] ?? ""), [normalizedCode]);

  function updateCode(value: string) {
    setCode(normalizeInviteCode(value).slice(0, 8));
    setError("");
  }

  async function submit() {
    if (!canSubmit) return;

    setJoining(true);
    setError("");

    try {
      await joinRoom({ inviteCode: normalizedCode });
      router.replace("/" as never);
    } catch (joinError) {
      setError(joinError instanceof Error ? joinError.message : "Could not join that room.");
    } finally {
      setJoining(false);
    }
  }

  return (
    <Screen contentClassName="px-0 pb-0 pt-0">
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View className="flex-1">
          <View className="flex-1 gap-6 px-5 pt-5">
            <JoinTopBar />

            <View className="gap-3">
              <StatusLabel>Join Room</StatusLabel>
              <Text className="text-[31px] font-semibold leading-9 text-foreground">
                Type the invite{"\n"}code you received.
              </Text>
              <Text className="text-sm font-semibold leading-5 text-muted-foreground">
                Enter 8 characters. Spaces and hyphens are cleaned up automatically.
              </Text>
            </View>

            <View className="gap-5 rounded-[32px] border border-border bg-card px-4 py-5 shadow-sm shadow-walnut/10">
              <View className="items-center">
                <View className="h-20 w-20 items-center justify-center rounded-[28px] bg-blue/20">
                  <KeyRound color={CONNECTED_COLORS.blue} size={34} strokeWidth={2.5} />
                </View>
              </View>

              <Pressable className="gap-3" onPress={() => inputRef.current?.focus()} role="button">
                <View className="flex-row gap-2">
                  {cells.map((character, index) => (
                    <View
                      key={index}
                      className={cn(
                        "h-12 min-w-0 flex-1 items-center justify-center rounded-2xl border bg-cream",
                        error ? "border-destructive/60" : character ? "border-clay" : "border-border"
                      )}
                    >
                      <Text className="font-mono text-lg font-semibold leading-6 text-foreground">{character || " "}</Text>
                    </View>
                  ))}
                </View>
                <TextInput
                  ref={inputRef}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  className="h-12 rounded-2xl border border-border bg-cream px-4 text-center font-mono text-base font-semibold text-foreground outline-none"
                  maxLength={11}
                  onChangeText={updateCode}
                  placeholder="ABCD-2345"
                  placeholderTextColor={CONNECTED_COLORS.muted}
                  returnKeyType="done"
                  value={code}
                />
              </Pressable>

              {error ? (
                <View className="rounded-[18px] border border-destructive/50 bg-card px-4 py-3">
                  <Text className="text-sm font-semibold leading-5 text-destructive">{error}</Text>
                </View>
              ) : (
                <View className="rounded-[18px] bg-secondary px-4 py-3">
                  <Text className="text-xs font-semibold leading-5 text-walnut">
                    If you already belong to this room, the code will take you back there without adding another membership.
                  </Text>
                </View>
              )}
            </View>
          </View>

          <BottomActionArea>
            <Button className="h-[52px]" disabled={!canSubmit} onPress={submit}>
              {joining ? <ActivityIndicator color={CONNECTED_COLORS.primaryForeground} /> : <Text>Join room</Text>}
            </Button>
          </BottomActionArea>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

function JoinTopBar() {
  return (
    <View className="flex-row items-center justify-between gap-3">
      <IconButton className="h-11 w-11" onPress={() => router.back()}>
        <ArrowLeft color={CONNECTED_COLORS.ink} size={20} />
      </IconButton>

      <View className="min-w-0 flex-1 flex-row items-center justify-center gap-2 rounded-full bg-card px-3 py-2 shadow-sm shadow-walnut/10">
        <BrandMark size="sm" className="h-9 w-9 rounded-2xl" />
        <View className="min-w-0">
          <Text className="text-sm font-bold leading-4 text-foreground">Join Room</Text>
          <Text className="text-xs leading-4 text-muted-foreground">8-character code</Text>
        </View>
      </View>

      <IconButton className="h-11 w-11">
        <CircleHelp color={CONNECTED_COLORS.ink} size={20} />
      </IconButton>
    </View>
  );
}

function normalizeInviteCode(value: string) {
  return value.replace(/[\s-]/g, "").toUpperCase();
}
