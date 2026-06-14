export type DisplayPreference = "name" | "nickname";

export interface ProfileAvatar {
  type: "initials" | "photo";
  key: string | null;
  url: string | null;
  mimeType: string | null;
  size: number | null;
  color: string;
}

export interface UserProfile {
  id: string;
  userId: string;
  name: string;
  nickname: string | null;
  displayPreference: DisplayPreference;
  avatar: ProfileAvatar;
  setupCompletedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UploadedProfileAvatar {
  type: "photo";
  key: string;
  url: string | null;
  mimeType: string;
  size: number;
}
