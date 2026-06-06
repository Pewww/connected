import { View } from "react-native";
import { Input } from "./input";
import { Text } from "./text";

interface TextFieldProps {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  secureTextEntry?: boolean;
  autoCapitalize?: "none" | "sentences" | "words" | "characters";
  keyboardType?: "default" | "email-address";
}

export function TextField(props: TextFieldProps) {
  return (
    <View className="gap-2">
      <Text variant="small">{props.label}</Text>
      <Input
        className="h-12"
        value={props.value}
        onChangeText={props.onChangeText}
        placeholder={props.placeholder}
        placeholderTextColor="#a3a3a3"
        secureTextEntry={props.secureTextEntry}
        autoCapitalize={props.autoCapitalize}
        keyboardType={props.keyboardType}
      />
    </View>
  );
}
