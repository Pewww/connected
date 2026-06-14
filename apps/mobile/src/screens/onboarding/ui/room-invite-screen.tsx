import { useState } from "react";
import { Alert, Platform, Share, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { ArrowLeft, Check, Copy, Send } from "lucide-react-native";
import { CONNECTED_COLORS } from "@/shared/lib/theme";
import { Button } from "@/shared/ui/button";
import { AvatarStack, BottomActionArea, BrandMark, IconButton, StatusLabel } from "@/shared/ui/foundation";
import { Screen } from "@/shared/ui/screen";
import { Text } from "@/shared/ui/text";

export function RoomInviteScreen() {
  const params = useLocalSearchParams<{ inviteCode?: string; name?: string; roomId?: string }>();
  const roomName = firstParam(params.name) || "Your room";
  const inviteCode = normalizeInviteCode(firstParam(params.inviteCode));
  const [feedback, setFeedback] = useState("");
  const displayCode = `${inviteCode.slice(0, 4)} ${inviteCode.slice(4)}`.trim();

  async function copyCode() {
    if (Platform.OS === "web" && typeof navigator !== "undefined" && navigator.clipboard) {
      await navigator.clipboard.writeText(inviteCode);
      setFeedback("Code copied.");
      return;
    }

    setFeedback("Share is ready on this device.");
    Alert.alert("Copy invite code", inviteCode);
  }

  async function shareCode() {
    try {
      await Share.share({
        message: `Join my Connected room "${roomName}" with this invite code: ${inviteCode}`
      });
      setFeedback("Share sheet opened.");
    } catch {
      setFeedback("Sharing did not finish. You can try again or skip for now.");
    }
  }

  return (
    <Screen contentClassName="px-0 pb-0 pt-0">
      <View className="flex-1">
        <View className="flex-1 gap-6 px-5 pt-5">
          <InviteTopBar />

          <View className="gap-3">
            <StatusLabel>Room Ready</StatusLabel>
            <Text className="text-[31px] font-semibold leading-9 text-foreground">
              Invite someone{"\n"}when you are ready.
            </Text>
            <Text className="text-sm font-semibold leading-5 text-muted-foreground">
              Share this 8-character code. It stays the same for this room.
            </Text>
          </View>

          <View className="gap-5 rounded-[32px] border border-border bg-card px-4 py-5 shadow-sm shadow-walnut/10">
            <View className="min-h-[148px] overflow-hidden rounded-[28px] bg-primary p-5">
              <View className="absolute -right-10 -top-12 h-40 w-40 rounded-full bg-amber opacity-90" />
              <View className="absolute -bottom-16 left-8 h-36 w-36 rounded-full bg-blue opacity-70" />
              <View className="relative flex-1 justify-between gap-6">
                <View className="gap-1">
                  <Text className="text-xs font-bold uppercase leading-4 text-primary-foreground">Connected room</Text>
                  <Text className="text-[25px] font-semibold leading-8 text-primary-foreground">{roomName}</Text>
                </View>
                <AvatarStack
                  size={42}
                  people={[
                    { initials: "Y", color: CONNECTED_COLORS.clay },
                    { initials: "?", color: CONNECTED_COLORS.sage }
                  ]}
                />
              </View>
            </View>

            <View className="items-center gap-3 rounded-[24px] border border-border bg-cream px-4 py-5">
              <Text variant="kicker" className="text-walnut">
                Invite code
              </Text>
              <Text className="font-mono text-[34px] font-semibold leading-10 text-foreground">{displayCode}</Text>
              <Text className="text-center text-xs font-semibold leading-5 text-muted-foreground">
                Read it as two groups of four. The saved code has no space.
              </Text>
            </View>

            {feedback ? (
              <View className="flex-row items-center gap-2 rounded-[18px] bg-secondary px-4 py-3">
                <Check color={CONNECTED_COLORS.clay} size={17} strokeWidth={3} />
                <Text className="min-w-0 flex-1 text-xs font-semibold leading-5 text-walnut">{feedback}</Text>
              </View>
            ) : null}
          </View>
        </View>

        <BottomActionArea className="gap-3">
          <View className="flex-row gap-3">
            <Button className="flex-1" variant="secondary" onPress={copyCode}>
              <Copy color={CONNECTED_COLORS.ink} size={17} />
              <Text>Copy code</Text>
            </Button>
            <Button className="flex-1" onPress={shareCode}>
              <Send color={CONNECTED_COLORS.primaryForeground} size={17} />
              <Text>Share</Text>
            </Button>
          </View>
          <Button variant="ghost" onPress={() => router.replace("/" as never)}>
            <Text>Later</Text>
          </Button>
        </BottomActionArea>
      </View>
    </Screen>
  );
}

function InviteTopBar() {
  return (
    <View className="flex-row items-center justify-between gap-3">
      <IconButton className="h-11 w-11" onPress={() => router.back()}>
        <ArrowLeft color={CONNECTED_COLORS.ink} size={20} />
      </IconButton>

      <View className="min-w-0 flex-1 flex-row items-center justify-center gap-2 rounded-full bg-card px-3 py-2 shadow-sm shadow-walnut/10">
        <BrandMark size="sm" className="h-9 w-9 rounded-2xl" />
        <View className="min-w-0">
          <Text className="text-sm font-bold leading-4 text-foreground">Invite Code</Text>
          <Text className="text-xs leading-4 text-muted-foreground">Bring people in</Text>
        </View>
      </View>

      <View className="h-11 w-11" />
    </View>
  );
}

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

function normalizeInviteCode(value: string) {
  return value.replace(/[\s-]/g, "").toUpperCase();
}
