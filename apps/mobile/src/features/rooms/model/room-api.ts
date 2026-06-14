import type { Room } from "@/entities/room/model";
import { apiRequest } from "@/shared/api/api-client";

export async function getRooms() {
  return apiRequest<{ rooms: Room[] }>("/api/rooms");
}

export async function createRoom(input: { color: string; name: string }) {
  return apiRequest<{ room: Room }>("/api/rooms", {
    method: "POST",
    body: input
  });
}

export async function joinRoom(input: { inviteCode: string }) {
  return apiRequest<{ room: Room }>("/api/rooms/join", {
    method: "POST",
    body: input
  });
}

export async function updateRoomSettings(roomId: string, input: { color?: string; overlayRoomIds?: string[] }) {
  return apiRequest<{ room: Room }>(`/api/rooms/${roomId}/settings`, {
    method: "PATCH",
    body: input
  });
}
