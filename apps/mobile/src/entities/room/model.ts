export interface RoomMembership {
  id: string;
  roomId: string;
  userId: string;
  joinedAt: string;
  createdByInviteCode: string | null;
}

export interface Room {
  id: string;
  name: string;
  inviteCode: string;
  memberCount: number;
  color: string;
  overlayRoomIds: string[];
  createdAt: string;
  updatedAt: string;
  currentUserMembership: RoomMembership;
}
