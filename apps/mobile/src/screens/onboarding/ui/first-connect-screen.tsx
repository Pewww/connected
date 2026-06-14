import type { ReactNode } from "react";
import { router } from "expo-router";
import { ArrowLeft, ArrowRight, DoorOpen, KeyRound, Plus } from "lucide-react-native";
import { Pressable, ScrollView, View } from "react-native";
import { CONNECTED_COLORS } from "@/shared/lib/theme";
import { AvatarStack, BrandMark, IconButton, StatusLabel } from "@/shared/ui/foundation";
import { Screen } from "@/shared/ui/screen";
import { Text } from "@/shared/ui/text";

export function FirstConnectScreen() {
  return (
    <Screen contentClassName="px-0 pb-0 pt-0">
      <ScrollView
        className="flex-1"
        contentContainerClassName="grow gap-5 px-5 pb-6 pt-5"
        showsVerticalScrollIndicator={false}
      >
        <FirstConnectTopBar />

        <View className="gap-3">
          <StatusLabel>First Connect</StatusLabel>
          <Text className="text-[31px] font-semibold leading-9 text-foreground">
            Who will you{"\n"}connect with?
          </Text>
          <Text className="text-sm font-semibold leading-5 text-muted-foreground">
            Start by opening a room. Your calendar appears after you have a relationship space.
          </Text>
        </View>

        <View className="min-h-[194px] overflow-hidden rounded-[32px] bg-primary p-5 shadow-md shadow-walnut/15">
          <View className="absolute -right-12 -top-8 h-44 w-44 rounded-full bg-amber opacity-90" />
          <View className="absolute -bottom-20 right-12 h-40 w-40 rounded-full bg-blue opacity-70" />
          <View className="absolute -bottom-14 -left-10 h-36 w-36 rounded-full bg-clay opacity-80" />
          <View className="relative flex-1 justify-between gap-6">
            <View className="gap-2">
              <View className="self-start rounded-full bg-card/90 px-3 py-1">
                <Text className="text-xs font-bold text-walnut">Start with a room</Text>
              </View>
              <Text className="max-w-[220px] text-[28px] font-semibold leading-8 text-primary-foreground">
                People first, calendar next.
              </Text>
            </View>
            <View className="flex-row items-end justify-between">
              <Text className="max-w-[188px] text-xs font-semibold leading-4 text-primary-foreground">
                Invite codes bring close people into the same shared space.
              </Text>
              <AvatarStack
                size={40}
                people={[
                  { initials: "Y", color: CONNECTED_COLORS.clay },
                  { initials: "M", color: CONNECTED_COLORS.amber },
                  { initials: "A", color: CONNECTED_COLORS.blue }
                ]}
              />
            </View>
          </View>
        </View>

        <View className="gap-3">
          <ActionCard
            description="Open a space for a partner, family, or group."
            icon={<Plus color={CONNECTED_COLORS.clay} size={21} strokeWidth={3} />}
            onPress={() => router.push("/create-room" as never)}
            title="Create a room"
            tone="clay"
          />
          <ActionCard
            description="Use an 8-character code from someone close."
            icon={<KeyRound color={CONNECTED_COLORS.blue} size={21} strokeWidth={2.5} />}
            onPress={() => router.push("/join-room" as never)}
            title="Join with a code"
            tone="blue"
          />
        </View>

        <Text className="px-2 text-center text-xs font-semibold leading-5 text-muted-foreground">
          No one to invite yet? Create a room first and skip sharing for now.
        </Text>
      </ScrollView>
    </Screen>
  );
}

function FirstConnectTopBar() {
  return (
    <View className="flex-row items-center justify-between gap-3">
      <IconButton className="h-11 w-11" onPress={() => router.back()}>
        <ArrowLeft color={CONNECTED_COLORS.ink} size={20} />
      </IconButton>

      <View className="min-w-0 flex-1 flex-row items-center justify-center gap-2 rounded-full bg-card px-3 py-2 shadow-sm shadow-walnut/10">
        <BrandMark size="sm" className="h-9 w-9 rounded-2xl" />
        <View className="min-w-0">
          <Text className="text-sm font-bold leading-4 text-foreground">First Connect</Text>
          <Text className="text-xs leading-4 text-muted-foreground">Create or join a room</Text>
        </View>
      </View>

      <IconButton className="h-11 w-11" onPress={() => router.push("/create-room" as never)}>
        <ArrowRight color={CONNECTED_COLORS.ink} size={20} />
      </IconButton>
    </View>
  );
}

function ActionCard(props: {
  description: string;
  icon: ReactNode;
  onPress: () => void;
  title: string;
  tone: "clay" | "blue";
}) {
  const background = props.tone === "clay" ? "bg-clay/10" : "bg-blue/15";

  return (
    <Pressable
      className="min-h-[82px] flex-row items-center gap-3 rounded-[24px] border border-border bg-card px-4 py-4 shadow-sm shadow-walnut/10"
      onPress={props.onPress}
      role="button"
    >
      <View className={`h-12 w-12 items-center justify-center rounded-[18px] ${background}`}>{props.icon}</View>
      <View className="min-w-0 flex-1 gap-1">
        <Text className="text-base font-semibold leading-5 text-foreground">{props.title}</Text>
        <Text className="text-xs font-semibold leading-4 text-muted-foreground">{props.description}</Text>
      </View>
      <DoorOpen color={CONNECTED_COLORS.muted} size={19} />
    </Pressable>
  );
}
