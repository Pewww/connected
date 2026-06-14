import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const activeRoomKey = "connected.activeRoomId";

export async function getStoredActiveRoomId() {
  if (Platform.OS === "web") {
    return typeof localStorage === "undefined" ? null : localStorage.getItem(activeRoomKey);
  }

  return SecureStore.getItemAsync(activeRoomKey);
}

export async function setStoredActiveRoomId(roomId: string) {
  if (Platform.OS === "web") {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(activeRoomKey, roomId);
    }
    return;
  }

  await SecureStore.setItemAsync(activeRoomKey, roomId);
}
