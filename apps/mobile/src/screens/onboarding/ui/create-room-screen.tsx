import { useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from "react-native";
import { router } from "expo-router";
import { ArrowLeft, Check, CircleHelp, Palette } from "lucide-react-native";
import { createRoom } from "@/features/rooms/model/room-api";
import { CONNECTED_COLORS } from "@/shared/lib/theme";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { BottomActionArea, BrandMark, IconButton, StatusLabel } from "@/shared/ui/foundation";
import { Screen } from "@/shared/ui/screen";
import { Text } from "@/shared/ui/text";

const roomColors = [
  { name: "Clay", value: CONNECTED_COLORS.clay },
  { name: "Amber", value: CONNECTED_COLORS.amber },
  { name: "Sage", value: CONNECTED_COLORS.sage },
  { name: "Blue", value: CONNECTED_COLORS.blue },
  { name: "Walnut", value: CONNECTED_COLORS.walnut },
  { name: "Rose", value: "#d68b91" },
  { name: "Olive", value: "#7f9167" },
  { name: "Teal", value: "#5f9b9a" },
  { name: "Sky", value: "#6f9fc9" },
  { name: "Indigo", value: "#7a82b8" },
  { name: "Plum", value: "#9a789b" },
  { name: "Slate", value: "#66727d" }
];

export function CreateRoomScreen() {
  const [name, setName] = useState("My Room");
  const [selectedColor, setSelectedColor] = useState(roomColors[0]?.value ?? CONNECTED_COLORS.clay);
  const [showPalette, setShowPalette] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const trimmedName = name.trim();
  const canSubmit = trimmedName.length > 0 && !saving;

  async function submit() {
    if (!canSubmit) return;

    setSaving(true);
    setError("");

    try {
      const result = await createRoom({ name: trimmedName, color: selectedColor });
      router.replace(
        `/room-invite?roomId=${encodeURIComponent(result.room.id)}&name=${encodeURIComponent(result.room.name)}&inviteCode=${encodeURIComponent(result.room.inviteCode)}` as never
      );
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : "Could not create this room.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Screen contentClassName="px-0 pb-0 pt-0">
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View className="flex-1">
          <ScrollView
            className="flex-1"
            contentContainerClassName="grow gap-6 px-5 pb-8 pt-5"
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <CreateRoomTopBar />

            <View className="gap-3">
              <StatusLabel>Create Room</StatusLabel>
              <Text className="text-[31px] font-semibold leading-9 text-foreground">
                Name your first{"\n"}relationship room.
              </Text>
              <Text className="text-sm font-semibold leading-5 text-muted-foreground">
                Keep it simple. You can invite someone after the room is created.
              </Text>
            </View>

            <View className="gap-5 rounded-[32px] border border-border bg-card px-4 pb-5 pt-5 shadow-sm shadow-walnut/10">
              <View className="gap-4">
                <View className="flex-row items-center justify-between gap-3">
                  <View className="h-24 w-24 rounded-[30px] border-4 border-background shadow-md shadow-walnut/10" style={{ backgroundColor: selectedColor }} />
                  <View className="min-w-0 flex-1 items-end gap-2">
                    <Text variant="kicker" className="text-walnut">
                      Room color
                    </Text>
                    <Button className="h-11 px-4" variant="secondary" onPress={() => setShowPalette((value) => !value)}>
                      <Palette color={CONNECTED_COLORS.ink} size={17} strokeWidth={2.5} />
                      <Text>{showPalette ? "Done" : "Edit color"}</Text>
                    </Button>
                  </View>
                </View>

                {showPalette ? (
                  <View className="flex-row flex-wrap gap-3 rounded-[22px] border border-border bg-cream p-3">
                    {roomColors.map((color) => {
                      const selected = selectedColor === color.value;

                      return (
                        <Pressable
                          key={color.value}
                          accessibilityLabel={color.name}
                          className={cn(
                            "h-12 w-12 items-center justify-center rounded-2xl border-2",
                            selected ? "border-foreground" : "border-background"
                          )}
                          onPress={() => setSelectedColor(color.value)}
                          role="button"
                          style={{ backgroundColor: color.value }}
                        >
                          {selected ? <Check color={CONNECTED_COLORS.primaryForeground} size={18} strokeWidth={3} /> : null}
                        </Pressable>
                      );
                    })}
                  </View>
                ) : null}
              </View>

              <View className="gap-1 rounded-[18px] border border-border bg-cream px-3 py-3">
                <Text variant="kicker" className="text-walnut">
                  Room name
                </Text>
                <TextInput
                  autoCapitalize="words"
                  className={cn("min-h-8 p-0 text-base font-semibold leading-5 text-foreground outline-none")}
                  onChangeText={setName}
                  placeholder="My Room"
                  placeholderTextColor={CONNECTED_COLORS.muted}
                  returnKeyType="done"
                  value={name}
                />
              </View>

              <View className="rounded-[18px] bg-secondary px-4 py-3">
                <Text className="text-xs font-semibold leading-5 text-walnut">
                  Starting alone is fine. Skipping the invite after this keeps the room as your solo calendar space.
                </Text>
              </View>
            </View>

            {error ? (
              <View className="rounded-[18px] border border-destructive/50 bg-card px-4 py-3">
                <Text className="text-sm font-semibold leading-5 text-destructive">{error}</Text>
              </View>
            ) : null}
          </ScrollView>

          <BottomActionArea>
            <Button className="h-[52px]" disabled={!canSubmit} onPress={submit}>
              {saving ? <ActivityIndicator color={CONNECTED_COLORS.primaryForeground} /> : <Text>Create room</Text>}
            </Button>
          </BottomActionArea>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

function CreateRoomTopBar() {
  return (
    <View className="flex-row items-center justify-between gap-3">
      <IconButton className="h-11 w-11" onPress={() => router.back()}>
        <ArrowLeft color={CONNECTED_COLORS.ink} size={20} />
      </IconButton>

      <View className="min-w-0 flex-1 flex-row items-center justify-center gap-2 rounded-full bg-card px-3 py-2 shadow-sm shadow-walnut/10">
        <BrandMark size="sm" className="h-9 w-9 rounded-2xl" />
        <View className="min-w-0">
          <Text className="text-sm font-bold leading-4 text-foreground">Create Room</Text>
          <Text className="text-xs leading-4 text-muted-foreground">A shared space</Text>
        </View>
      </View>

      <IconButton className="h-11 w-11">
        <CircleHelp color={CONNECTED_COLORS.ink} size={20} />
      </IconButton>
    </View>
  );
}
