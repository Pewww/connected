import { useState } from "react";
import { ScrollView, View } from "react-native";
import { Heart, MessageCircle, Plus } from "lucide-react-native";
import { Button } from "@/shared/ui/button";
import {
  AvatarStack,
  BrandLockup,
  IconButton,
  RelationshipPill,
  SegmentedToggle,
  SoftPanel,
  StatusLabel
} from "@/shared/ui/foundation";
import { Screen } from "@/shared/ui/screen";
import { Text } from "@/shared/ui/text";
import { TextField } from "@/shared/ui/text-field";
import { CONNECTED_COLORS } from "@/shared/lib/theme";

type Segment = "tone" | "flow";

const swatches = [
  { name: "Ink", color: CONNECTED_COLORS.ink },
  { name: "Clay", color: CONNECTED_COLORS.clay },
  { name: "Amber", color: CONNECTED_COLORS.amber },
  { name: "Sage", color: CONNECTED_COLORS.sage },
  { name: "Blue", color: CONNECTED_COLORS.blue },
  { name: "Line", color: CONNECTED_COLORS.line }
];

export function HomeScreen() {
  const [segment, setSegment] = useState<Segment>("tone");
  const [note, setNote] = useState("");

  return (
    <Screen>
      <ScrollView className="flex-1" contentContainerClassName="gap-6 pb-8" showsVerticalScrollIndicator={false}>
        <View className="gap-4">
          <BrandLockup subtitle="Warm relationship-first mobile system" />
          <View className="flex-row items-center justify-between gap-3">
            <StatusLabel>Foundation</StatusLabel>
            <AvatarStack
              people={[
                { initials: "J", color: CONNECTED_COLORS.clay },
                { initials: "M", color: CONNECTED_COLORS.sage },
                { initials: "A", color: CONNECTED_COLORS.blue }
              ]}
            />
          </View>
          <View className="gap-2">
            <Text variant="display">Connected UI</Text>
            <Text variant="body" className="text-muted-foreground">
              Tokens, type, controls, and relationship surfaces for the app shell.
            </Text>
          </View>
        </View>

        <SoftPanel className="gap-4">
          <View className="gap-2">
            <Text variant="kicker">Color</Text>
            <Text variant="section">Warm light tokens</Text>
          </View>
          <View className="flex-row flex-wrap gap-3">
            {swatches.map((swatch) => (
              <View key={swatch.name} className="w-[30%] min-w-[84px] gap-2">
                <View className="h-12 rounded-2xl border border-border" style={{ backgroundColor: swatch.color }} />
                <Text variant="caption">{swatch.name}</Text>
              </View>
            ))}
          </View>
        </SoftPanel>

        <View className="gap-3">
          <Text variant="kicker">Typography</Text>
          <Text variant="title">Quiet hierarchy</Text>
          <Text variant="section">Section heading</Text>
          <Text variant="body" className="text-muted-foreground">
            Body copy stays calm and readable on compact mobile widths.
          </Text>
          <Text variant="caption">Caption / supporting metadata</Text>
        </View>

        <SoftPanel className="gap-4 bg-card">
          <View className="flex-row flex-wrap gap-2">
            <RelationshipPill label="Partner" />
            <RelationshipPill label="Family" tone="sage" />
            <RelationshipPill label="Plan" tone="amber" />
          </View>
          <SegmentedToggle
            value={segment}
            onChange={setSegment}
            options={[
              { label: "Tone", value: "tone", icon: <Heart color={segment === "tone" ? CONNECTED_COLORS.ink : CONNECTED_COLORS.muted} size={16} /> },
              { label: "Flow", value: "flow", icon: <MessageCircle color={segment === "flow" ? CONNECTED_COLORS.ink : CONNECTED_COLORS.muted} size={16} /> }
            ]}
          />
          <TextField label="Shared note" value={note} onChangeText={setNote} placeholder="Dinner after work" />
          <View className="flex-row items-center gap-3">
            <Button className="flex-1">
              <Text>Primary action</Text>
            </Button>
            <IconButton>
              <Plus color={CONNECTED_COLORS.ink} size={18} />
            </IconButton>
          </View>
        </SoftPanel>

        <SoftPanel className="gap-3">
          <Text variant="kicker">Surface</Text>
          <Text variant="section">Dinner check-in</Text>
          <Text variant="body" className="text-muted-foreground">
            Soft panels, rounded controls, and tactile borders are the default pattern.
          </Text>
          <Button variant="secondary">
            <MessageCircle color={CONNECTED_COLORS.ink} size={17} />
            <Text>Send a note</Text>
          </Button>
        </SoftPanel>
      </ScrollView>
    </Screen>
  );
}
