export type RepeatFrequency = "none" | "daily" | "weekly" | "monthly" | "yearly";
export type ReminderPreset = "at_start" | "1_hour_before" | "1_day_before" | "7_days_before";

export interface CalendarEvent {
  id: string;
  instanceId: string;
  roomId: string;
  sourceRoomId: string;
  sourceRoomName: string;
  sourceRoomColor: string;
  creatorUserId: string;
  title: string;
  description: string | null;
  startAt: string;
  endAt: string;
  allDay: boolean;
  timezone: string;
  repeatFrequency: RepeatFrequency;
  reminders: ReminderPreset[];
  isOverlay: boolean;
  canEdit: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CalendarEventInput {
  roomId: string;
  title: string;
  description?: string | null;
  startAt: string;
  endAt: string;
  allDay: boolean;
  timezone: string;
  repeatFrequency: RepeatFrequency;
  reminders: ReminderPreset[];
}
