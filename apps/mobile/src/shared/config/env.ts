import { Platform } from "react-native";

const apiUrl = process.env.EXPO_PUBLIC_API_URL;

export const env = {
  apiUrl: apiUrl || localApiUrl()
};

function localApiUrl() {
  if (Platform.OS === "android") return "http://10.0.2.2:8787";
  if (Platform.OS === "web") return "http://localhost:8787";
  return "http://127.0.0.1:8787";
}
