import type { ReactNode } from "react";
import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CONNECTED_COLORS, CONNECTED_THEME } from "@/shared/lib/theme";
import { cn } from "@/shared/lib/utils";
import { Button, type ButtonProps } from "@/shared/ui/button";
import { Text } from "@/shared/ui/text";

type Tone = "clay" | "sage" | "amber" | "blue" | "walnut";

const toneClass: Record<Tone, string> = {
  clay: "bg-clay/15 text-clay",
  sage: "bg-sage/20 text-walnut",
  amber: "bg-amber/20 text-walnut",
  blue: "bg-blue/20 text-walnut",
  walnut: "bg-walnut/15 text-walnut"
};

interface BrandMarkProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function BrandMark({ size = "md", className }: BrandMarkProps) {
  const sizes = {
    sm: "h-9 w-9",
    md: "h-12 w-12",
    lg: "h-16 w-16"
  };

  return (
    <View className={cn("items-center justify-center rounded-2xl bg-primary shadow-md shadow-walnut/15", sizes[size], className)}>
      <View className="h-5 w-5 rounded-full bg-primary-foreground" />
      <View className="absolute right-2 top-2 h-3 w-3 rounded-full bg-clay" />
    </View>
  );
}

interface BrandLockupProps {
  subtitle?: string;
  className?: string;
}

export function BrandLockup({ subtitle, className }: BrandLockupProps) {
  return (
    <View className={cn("flex-row items-center gap-3", className)}>
      <BrandMark />
      <View className="gap-1">
        <Text variant="section">Connected</Text>
        {subtitle ? <Text variant="caption">{subtitle}</Text> : null}
      </View>
    </View>
  );
}

interface AvatarStackProps {
  people: { initials: string; color?: string }[];
  size?: number;
  className?: string;
}

export function AvatarStack({ people, size = 36, className }: AvatarStackProps) {
  return (
    <View className={cn("flex-row items-center", className)}>
      {people.map((person, index) => (
        <View
          key={`${person.initials}-${index}`}
          className={cn("items-center justify-center rounded-full border-2 border-background", index > 0 && "-ml-3")}
          style={{
            width: size,
            height: size,
            backgroundColor: person.color ?? [CONNECTED_COLORS.clay, CONNECTED_COLORS.sage, CONNECTED_COLORS.blue][index % 3]
          }}
        >
          <Text className="text-xs font-semibold text-primary-foreground">{person.initials}</Text>
        </View>
      ))}
    </View>
  );
}

interface RelationshipPillProps {
  label: string;
  tone?: Tone;
  className?: string;
}

export function RelationshipPill({ label, tone = "clay", className }: RelationshipPillProps) {
  return (
    <View className={cn("self-start rounded-full px-3 py-1.5", toneClass[tone], className)}>
      <Text variant="caption" className={cn("font-semibold", toneClass[tone])}>
        {label}
      </Text>
    </View>
  );
}

interface StatusLabelProps {
  children: ReactNode;
  tone?: Tone;
  className?: string;
}

export function StatusLabel({ children, tone = "clay", className }: StatusLabelProps) {
  return (
    <View className={cn("self-start rounded-full px-2.5 py-1", toneClass[tone], className)}>
      <Text variant="kicker" className={toneClass[tone]}>
        {children}
      </Text>
    </View>
  );
}

interface SoftPanelProps {
  children: ReactNode;
  className?: string;
}

export function SoftPanel({ children, className }: SoftPanelProps) {
  return (
    <View className={cn("min-w-0 rounded-3xl border border-border bg-cream p-5 shadow-sm shadow-walnut/10", className)}>
      {children}
    </View>
  );
}

interface SegmentedToggleProps<Value extends string> {
  value: Value;
  options: { label: string; value: Value; icon?: ReactNode }[];
  onChange: (value: Value) => void;
  className?: string;
}

export function SegmentedToggle<Value extends string>({
  value,
  options,
  onChange,
  className
}: SegmentedToggleProps<Value>) {
  return (
    <View className={cn("max-w-full flex-row overflow-hidden rounded-full border border-border bg-secondary p-1", className)}>
      {options.map((option) => {
        const selected = option.value === value;

        return (
          <Pressable
            key={option.value}
            className={cn("min-h-9 min-w-0 flex-1 flex-row items-center justify-center gap-1.5 rounded-full px-3", selected && "bg-card shadow-sm shadow-walnut/10")}
            onPress={() => onChange(option.value)}
            role="button"
          >
            {option.icon}
            <Text variant="label" className={selected ? "text-foreground" : "text-muted-foreground"}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

interface BottomActionAreaProps {
  children: ReactNode;
  className?: string;
}

export function BottomActionArea({ children, className }: BottomActionAreaProps) {
  const insets = useSafeAreaInsets();

  return (
    <View
      className={cn("border-t border-border bg-background px-5 pt-3", className)}
      style={{ paddingBottom: Math.max(insets.bottom, 16) }}
    >
      {children}
    </View>
  );
}

export function FloatingActionButton({ className, ...props }: ButtonProps) {
  return (
    <Button
      variant="primary"
      size="icon"
      className={cn("h-14 w-14 shadow-lg shadow-walnut/20", className)}
      style={{
        shadowColor: CONNECTED_THEME.shadow.color,
        shadowOpacity: CONNECTED_THEME.shadow.opacity,
        shadowRadius: CONNECTED_THEME.shadow.radius,
        shadowOffset: CONNECTED_THEME.shadow.offset
      }}
      {...props}
    />
  );
}

export function IconButton({ className, ...props }: ButtonProps) {
  return <Button variant="icon" size="icon" className={className} {...props} />;
}
