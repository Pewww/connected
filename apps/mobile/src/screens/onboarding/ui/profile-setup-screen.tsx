import type { ComponentProps } from "react";
import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { ArrowLeft, CircleHelp, ImagePlus, Plus, X } from "lucide-react-native";
import type { DisplayPreference, UploadedProfileAvatar } from "@/entities/profile/model";
import { useSession } from "@/features/auth/model/use-session";
import { saveProfile, uploadProfileAvatar } from "@/features/profile/model/profile-api";
import { CONNECTED_COLORS } from "@/shared/lib/theme";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { BrandMark, IconButton, SegmentedToggle } from "@/shared/ui/foundation";
import { Screen } from "@/shared/ui/screen";
import { Text } from "@/shared/ui/text";

const avatarColors = [
  CONNECTED_COLORS.clay,
  CONNECTED_COLORS.amber,
  CONNECTED_COLORS.sage,
  CONNECTED_COLORS.blue,
  CONNECTED_COLORS.walnut
];

export function ProfileSetupScreen() {
  const { user } = useSession();
  const [editedName, setEditedName] = useState<string | null>(null);
  const [nickname, setNickname] = useState("");
  const [displayPreference, setDisplayPreference] = useState<DisplayPreference>("nickname");
  const [selectedImageUri, setSelectedImageUri] = useState<string | null>(null);
  const [uploadedAvatar, setUploadedAvatar] = useState<UploadedProfileAvatar | null>(null);
  const [avatarLoading, setAvatarLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const name = editedName ?? getInitialName(user?.name);
  const trimmedName = name.trim();
  const trimmedNickname = nickname.trim();
  const canSubmit = trimmedName.length > 0 && trimmedNickname.length > 0 && !saving && !avatarLoading;
  const avatarLabel =
    displayPreference === "nickname" ? trimmedNickname || trimmedName : trimmedName;
  const initials = useMemo(() => getInitials(avatarLabel || "You"), [avatarLabel]);
  const avatarColor = useMemo(() => pickAvatarColor(user?.id ?? "Connected"), [user?.id]);

  async function pickAvatar() {
    if (avatarLoading || saving) return;

    setAvatarLoading(true);
    setError("");

    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        setError("Photo library access is needed to choose an avatar.");
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85
      });

      if (result.canceled || !result.assets[0]) return;

      const asset = result.assets[0];
      const mimeType = asset.mimeType ?? "image/jpeg";
      const fileName = asset.fileName ?? `profile-avatar.${mimeType.split("/")[1] ?? "jpg"}`;
      const upload = await uploadProfileAvatar({
        uri: asset.uri,
        file: asset.file,
        fileName,
        mimeType
      });

      setSelectedImageUri(asset.uri);
      setUploadedAvatar(upload.avatar);
    } catch (avatarError) {
      setError(avatarError instanceof Error ? avatarError.message : "Could not upload that avatar.");
    } finally {
      setAvatarLoading(false);
    }
  }

  function removeAvatar() {
    if (avatarLoading || saving) return;

    setSelectedImageUri(null);
    setUploadedAvatar(null);
    setError("");
  }

  async function submit() {
    if (!canSubmit) return;

    setSaving(true);
    setError("");

    try {
      await saveProfile({
        name: trimmedName,
        nickname: trimmedNickname,
        displayPreference,
        avatar: uploadedAvatar
      });

      router.replace("/");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save your profile.");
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
            contentContainerClassName="grow gap-6 px-5 pb-6 pt-5"
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <ProfileTopBar />

            <View className="gap-3">
              <Text className="text-[32px] font-semibold leading-9 text-foreground">
                Set how you{"\n"}show up first.
              </Text>
              <Text className="text-sm font-semibold leading-5 text-muted-foreground">
                This is your default profile. You can edit it later and use different names or avatars in each room.
              </Text>
            </View>

            <View className="gap-4 rounded-[32px] border border-border bg-card px-4 pb-4 pt-5 shadow-sm shadow-walnut/10">
              <View className="items-center">
                <View className="relative h-24 w-24">
                  <Pressable
                    className="h-full w-full items-center justify-center overflow-hidden rounded-[28px] border-4 border-background bg-secondary"
                    disabled={avatarLoading || saving}
                    onPress={pickAvatar}
                    role="button"
                  >
                    {selectedImageUri ? (
                      <Image source={{ uri: selectedImageUri }} className="h-full w-full rounded-[24px]" />
                    ) : (
                      <View className="h-full w-full items-center justify-center rounded-[24px]" style={{ backgroundColor: avatarColor }}>
                        <Text className="text-3xl font-semibold text-primary-foreground">{initials}</Text>
                      </View>
                    )}
                  </Pressable>
                  <Pressable
                    className="absolute -bottom-1 -right-1 h-9 w-9 items-center justify-center rounded-full border-4 border-card bg-clay"
                    disabled={avatarLoading || saving}
                    hitSlop={8}
                    onPress={pickAvatar}
                    role="button"
                  >
                    {avatarLoading ? (
                      <ActivityIndicator color={CONNECTED_COLORS.primaryForeground} size="small" />
                    ) : selectedImageUri ? (
                      <ImagePlus color={CONNECTED_COLORS.primaryForeground} size={17} />
                    ) : (
                      <Plus color={CONNECTED_COLORS.primaryForeground} size={19} strokeWidth={3} />
                    )}
                  </Pressable>
                  {selectedImageUri ? (
                    <Pressable
                      className="absolute -left-1 -top-1 h-8 w-8 items-center justify-center rounded-full border-4 border-card bg-primary"
                      disabled={avatarLoading || saving}
                      hitSlop={8}
                      onPress={removeAvatar}
                      role="button"
                    >
                      <X color={CONNECTED_COLORS.primaryForeground} size={14} strokeWidth={3} />
                    </Pressable>
                  ) : null}
                </View>
              </View>

              <View className="gap-2">
                <ProfileField
                  autoCapitalize="words"
                  label="Name"
                  onChangeText={setEditedName}
                  placeholder="Your full name"
                  returnKeyType="next"
                  textContentType="name"
                  value={name}
                />
                <ProfileField
                  autoCapitalize="words"
                  label="Nickname"
                  onChangeText={setNickname}
                  placeholder="What close rooms can call you"
                  returnKeyType="done"
                  value={nickname}
                />
                <View className="gap-3 rounded-[18px] border border-border bg-cream px-3 py-3">
                  <Text variant="kicker" className="text-walnut">
                    Default display
                  </Text>
                  <SegmentedToggle
                    value={displayPreference}
                    onChange={setDisplayPreference}
                    options={[
                      { label: "Name", value: "name" },
                      { label: "Nickname", value: "nickname" }
                    ]}
                  />
                </View>
              </View>

              <View className="rounded-[18px] bg-secondary px-4 py-3">
                <Text className="text-xs font-semibold leading-5 text-walnut">
                  You can change this later. Each room can also have its own name, nickname, and avatar.
                </Text>
              </View>
            </View>

            {error ? (
              <View className="rounded-[18px] border border-destructive/50 bg-card px-4 py-3">
                <Text className="text-sm font-semibold leading-5 text-destructive">{error}</Text>
              </View>
            ) : null}
          </ScrollView>

          <View className="border-t border-transparent bg-background px-5 pb-5 pt-2">
            <Button className="h-[52px]" disabled={!canSubmit} onPress={submit}>
              {saving ? <ActivityIndicator color={CONNECTED_COLORS.primaryForeground} /> : <Text>Save profile</Text>}
            </Button>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

function ProfileTopBar() {
  return (
    <View className="flex-row items-center justify-between gap-3">
      <IconButton className="h-11 w-11" onPress={() => router.back()}>
        <ArrowLeft color={CONNECTED_COLORS.ink} size={20} />
      </IconButton>

      <View className="min-w-0 flex-1 flex-row items-center justify-center gap-2 rounded-full bg-card px-3 py-2 shadow-sm shadow-walnut/10">
        <BrandMark size="sm" className="h-9 w-9 rounded-2xl" />
        <View className="min-w-0">
          <Text className="text-sm font-bold leading-4 text-foreground">Profile</Text>
          <Text className="text-xs leading-4 text-muted-foreground">A light setup</Text>
        </View>
      </View>

      <IconButton className="h-11 w-11">
        <CircleHelp color={CONNECTED_COLORS.ink} size={20} />
      </IconButton>
    </View>
  );
}

function ProfileField(props: ComponentProps<typeof TextInput> & { label: string }) {
  const { className, label, ...inputProps } = props;

  return (
    <View className="gap-1 rounded-[18px] border border-border bg-cream px-3 py-3">
      <Text variant="kicker" className="text-walnut">
        {label}
      </Text>
      <TextInput
        className={cn("min-h-7 p-0 text-base font-semibold leading-5 text-foreground outline-none", className)}
        placeholderTextColor={CONNECTED_COLORS.muted}
        {...inputProps}
      />
    </View>
  );
}

function getInitialName(name: string | undefined) {
  const trimmed = name?.trim();
  return trimmed ? trimmed : "";
}

function getInitials(value: string) {
  const parts = value.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "Y";
  const second = parts.length > 1 ? parts[parts.length - 1]?.[0] : "";
  return `${first}${second}`.toUpperCase();
}

function pickAvatarColor(value: string) {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
  }

  return avatarColors[hash % avatarColors.length];
}
