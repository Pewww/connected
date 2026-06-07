import type { PropsWithChildren } from "react";
import { View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { cn } from "@/shared/lib/utils";

interface ScreenProps extends PropsWithChildren {
  className?: string;
  contentClassName?: string;
}

export function Screen({ children, className, contentClassName }: ScreenProps) {
  return (
    <SafeAreaView className={cn("flex-1 bg-background", className)}>
      <View
        className={cn("w-full flex-1 px-5 pb-5 pt-5", contentClassName)}
      >
        {children}
      </View>
    </SafeAreaView>
  );
}
