import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CalendarDays, Heart, House, User } from "lucide-react-native";
import { CONNECTED_COLORS, CONNECTED_THEME } from "@/shared/lib/theme";
import { cn } from "@/shared/lib/utils";
import { Text } from "@/shared/ui/text";

const tabMeta = {
  index: { label: "Calendar", icon: CalendarDays },
  rooms: { label: "Rooms", icon: House },
  memories: { label: "Memories", icon: Heart },
  me: { label: "Me", icon: User }
} as const;

type TabRoute = {
  key: string;
  name: string;
  params?: object;
};

type AppTabBarProps = {
  descriptors: Record<string, { options: object }>;
  navigation: {
    emit: (event: { type: "tabPress"; target: string; canPreventDefault: true }) => { defaultPrevented: boolean };
    navigate: (name: string, params?: object) => void;
  };
  state: {
    index: number;
    routes: TabRoute[];
  };
};

export function AppTabBar({ descriptors, navigation, state }: AppTabBarProps) {
  const insets = useSafeAreaInsets();
  const visibleRoutes = state.routes.filter((route) => {
    const options = descriptors[route.key]?.options as { href?: unknown } | undefined;
    return route.name in tabMeta && options?.href !== null;
  });

  return (
    <View className="absolute bottom-0 left-0 right-0 px-[18px]" style={{ paddingBottom: Math.max(insets.bottom, 12) }}>
      <View
        className="h-[66px] flex-row items-center rounded-full border border-border bg-card/95 p-[7px] shadow-lg shadow-walnut/15"
        style={{
          shadowColor: CONNECTED_THEME.shadow.color,
          shadowOpacity: 0.16,
          shadowRadius: 22,
          shadowOffset: { width: 0, height: 10 }
        }}
      >
        {visibleRoutes.map((route: TabRoute) => {
          const focused = state.index === state.routes.findIndex((stateRoute) => stateRoute.key === route.key);
          const meta = tabMeta[route.name as keyof typeof tabMeta];
          const Icon = meta.icon;

          function onPress() {
            const event = navigation.emit({
              type: "tabPress",
              target: route.key,
              canPreventDefault: true
            });

            if (!focused && !event.defaultPrevented) {
              navigation.navigate(route.name, route.params);
            }
          }

          return (
            <Pressable
              key={route.key}
              accessibilityRole="button"
              accessibilityState={focused ? { selected: true } : {}}
              className={cn(
                "h-full min-w-0 flex-1 items-center justify-center gap-0.5 rounded-full px-1",
                focused && "bg-primary"
              )}
              onPress={onPress}
            >
              <Icon
                color={focused ? CONNECTED_COLORS.primaryForeground : CONNECTED_COLORS.muted}
                size={20}
                strokeWidth={focused ? 2.7 : 2.3}
              />
              <Text
                numberOfLines={1}
                className={cn(
                  "max-w-full text-[10px] font-extrabold leading-3",
                  focused ? "text-primary-foreground" : "text-muted-foreground"
                )}
              >
                {meta.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
