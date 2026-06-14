import type { CalendarEvent, CalendarEventInput } from "@/entities/calendar-event/model";
import { apiRequest } from "@/shared/api/api-client";

export async function getCalendarEvents(input: { roomId: string; from: string; to: string }) {
  const params = new URLSearchParams(input);
  return apiRequest<{ events: CalendarEvent[] }>(`/api/calendar/events?${params.toString()}`);
}

export async function createCalendarEvent(input: CalendarEventInput) {
  return apiRequest<{ event: CalendarEvent }>("/api/calendar/events", {
    method: "POST",
    body: { ...input }
  });
}

export async function updateCalendarEvent(eventId: string, input: CalendarEventInput) {
  return apiRequest<{ event: CalendarEvent }>(`/api/calendar/events/${eventId}`, {
    method: "PATCH",
    body: { ...input }
  });
}

export async function deleteCalendarEvent(eventId: string) {
  return apiRequest<void>(`/api/calendar/events/${eventId}`, {
    method: "DELETE"
  });
}
