import type { CalendarEvent } from "@/entities/calendar-event/model";

export interface CalendarDay {
  date: Date;
  key: string;
  day: number;
  inMonth: boolean;
  isToday: boolean;
}

export function getMonthGrid(month: Date) {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const start = new Date(first);
  start.setDate(first.getDate() - first.getDay());

  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);

    return {
      date,
      key: toDateKey(date),
      day: date.getDate(),
      inMonth: date.getMonth() === month.getMonth(),
      isToday: toDateKey(date) === toDateKey(new Date())
    };
  });
}

export function getGridRange(month: Date) {
  const days = getMonthGrid(month);
  const first = days[0]?.date ?? month;
  const last = days[days.length - 1]?.date ?? month;
  const from = startOfDay(first);
  const to = endOfDay(last);

  return { from: from.toISOString(), to: to.toISOString() };
}

export function getMonthWindowRange(month: Date, overscanMonths: number) {
  const startMonth = new Date(month.getFullYear(), month.getMonth() - overscanMonths, 1);
  const endMonth = new Date(month.getFullYear(), month.getMonth() + overscanMonths, 1);
  const startRange = getGridRange(startMonth);
  const endRange = getGridRange(endMonth);

  return { from: startRange.from, to: endRange.to };
}

export function toDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export function formatMonthTitle(date: Date) {
  return date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

export function formatDayTitle(date: Date) {
  return date.toLocaleDateString("en-US", { month: "long", day: "numeric", weekday: "long" });
}

export function formatEventTime(event: CalendarEvent) {
  if (event.allDay) return "All day";

  const start = new Date(event.startAt);
  const end = new Date(event.endAt);
  const sameDay = toDateKey(start) === toDateKey(end);
  const startLabel = start.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  const endLabel = end.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

  if (sameDay) return `${startLabel} - ${endLabel}`;

  return `${start.toLocaleDateString("en-US", { month: "short", day: "numeric" })} ${startLabel} - ${end.toLocaleDateString("en-US", { month: "short", day: "numeric" })} ${endLabel}`;
}

export function eventsForDate(events: CalendarEvent[], date: Date) {
  const dayStart = startOfDay(date);
  const dayEnd = endOfDay(date);

  return events
    .filter((event) => new Date(event.startAt) <= dayEnd && new Date(event.endAt) >= dayStart)
    .sort(compareEvents);
}

export function compareEvents(a: CalendarEvent, b: CalendarEvent) {
  if (a.allDay !== b.allDay) return a.allDay ? -1 : 1;
  return new Date(a.startAt).getTime() - new Date(b.startAt).getTime();
}

export function startOfDay(date: Date) {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next;
}

export function endOfDay(date: Date) {
  const next = new Date(date);
  next.setHours(23, 59, 59, 999);
  return next;
}

export function addMonths(date: Date, delta: number) {
  const next = new Date(date);
  next.setMonth(next.getMonth() + delta);
  return next;
}
