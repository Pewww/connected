import { View, type KeyboardTypeOptions } from "react-native";
import { CONNECTED_COLORS } from "@/shared/lib/theme";
import { Input } from "./input";
import { Text } from "./text";

interface TextFieldProps {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  secureTextEntry?: boolean;
  autoCapitalize?: "none" | "sentences" | "words" | "characters";
  keyboardType?: KeyboardTypeOptions;
}

export function TextField(props: TextFieldProps) {
  return (
    <View className="gap-2">
      <Text variant="label">{props.label}</Text>
      <Input
        className="h-14"
        value={props.value}
        onChangeText={props.onChangeText}
        placeholder={props.placeholder}
        placeholderTextColor={CONNECTED_COLORS.muted}
        secureTextEntry={props.secureTextEntry}
        autoCapitalize={props.autoCapitalize}
        keyboardType={props.keyboardType}
      />
    </View>
  );
}
