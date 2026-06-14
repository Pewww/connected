import type { ReactNode } from "react";
import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Switch,
  TextInput,
  View
} from "react-native";
import { router } from "expo-router";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import {
  AlarmClock,
  Bell,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  Layers,
  Plus,
  Repeat2,
  Trash2,
  X
} from "lucide-react-native";
import type { CalendarEvent, CalendarEventInput, ReminderPreset, RepeatFrequency } from "@/entities/calendar-event/model";
import type { Room } from "@/entities/room/model";
import { useSession } from "@/features/auth/model/use-session";
import { createCalendarEvent, deleteCalendarEvent, updateCalendarEvent } from "@/features/calendar/model/calendar-api";
import { getStoredActiveRoomId, setStoredActiveRoomId } from "@/features/calendar/model/active-room-storage";
import {
  eventsForDate,
  formatDayTitle,
  formatEventTime,
  formatMonthTitle,
  getMonthGrid,
  toDateKey
} from "@/features/calendar/model/calendar-utils";
import { useCalendarEvents } from "@/features/calendar/model/use-calendar-events";
import { updateRoomSettings } from "@/features/rooms/model/room-api";
import { useRooms } from "@/features/rooms/model/use-rooms";
import { CONNECTED_COLORS } from "@/shared/lib/theme";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { AvatarStack, FloatingActionButton, IconButton, SoftPanel, StatusLabel } from "@/shared/ui/foundation";
import { Screen } from "@/shared/ui/screen";
import { Text } from "@/shared/ui/text";

const weekDays = ["S", "M", "T", "W", "T", "F", "S"];
const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const monthPageGap = 28;
const monthSwipeThreshold = 58;
const monthSwipeVelocityThreshold = 700;
const repeatOptions: { label: string; value: RepeatFrequency }[] = [
  { label: "None", value: "none" },
  { label: "Daily", value: "daily" },
  { label: "Weekly", value: "weekly" },
  { label: "Monthly", value: "monthly" },
  { label: "Yearly", value: "yearly" }
];
const reminderOptions: { label: string; value: ReminderPreset }[] = [
  { label: "At start", value: "at_start" },
  { label: "1 hour", value: "1_hour_before" },
  { label: "1 day", value: "1_day_before" },
  { label: "7 days", value: "7_days_before" }
];

type ActiveSheet = "rooms" | "date" | "editor" | "detail" | "month-picker" | null;

export function HomeScreen() {
  const { user } = useSession();
  const { error: roomsError, loading: roomsLoading, refresh: refreshRooms, rooms } = useRooms(user?.id);
  const [calendarAnchorMonth] = useState(() => startOfMonth(new Date()));
  const [activeRoomId, setActiveRoomId] = useState<string | undefined>();
  const [{ month, monthOffset, selectedDate }, setCalendarCursor] = useState(() => {
    const today = new Date();
    const initialMonth = startOfMonth(today);

    return { month: initialMonth, monthOffset: monthsBetween(calendarAnchorMonth, initialMonth), selectedDate: today };
  });
  const [sheet, setSheet] = useState<ActiveSheet>(null);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [detailEvent, setDetailEvent] = useState<CalendarEvent | null>(null);
  const [monthPageHeightValue, setMonthPageHeightValue] = useState(0);

  useEffect(() => {
    let active = true;

    void getStoredActiveRoomId().then((storedRoomId) => {
      if (active) setActiveRoomId(storedRoomId ?? undefined);
    });

    return () => {
      active = false;
    };
  }, []);

  const activeRoom = rooms.find((room) => room.id === activeRoomId) ?? rooms[0];
  const calendar = useCalendarEvents(activeRoom?.id, month, 1);
  const monthPageStride = monthPageHeightValue + monthPageGap;
  const monthPages = useMemo(
    () =>
      [-1, 0, 1].map((delta) => {
        const pageMonth = new Date(month.getFullYear(), month.getMonth() + delta, 1);

        return {
          gridDays: getMonthGrid(pageMonth),
          key: toDateKey(pageMonth),
          month: pageMonth,
          offset: monthOffset + delta,
          selectedDate:
            delta === 0 ? selectedDate : clampDateToMonth(selectedDate, pageMonth.getFullYear(), pageMonth.getMonth())
        };
      }),
    [month, monthOffset, selectedDate]
  );
  const selectedEvents = useMemo(() => eventsForDate(calendar.events, selectedDate), [calendar.events, selectedDate]);
  const monthSectionTranslateY = useSharedValue(0);
  const monthSwipeActive = useSharedValue(false);

  useLayoutEffect(() => {
    if (monthPageHeightValue) monthSectionTranslateY.set(-monthOffset * monthPageStride);
  }, [monthOffset, monthPageHeightValue, monthPageStride, monthSectionTranslateY]);

  const completeMonthSwipe = useCallback(
    (delta: number) => {
      setCalendarCursor((current) => {
        const nextVisibleMonth = new Date(current.month.getFullYear(), current.month.getMonth() + delta, 1);

        return {
          month: nextVisibleMonth,
          monthOffset: current.monthOffset + delta,
          selectedDate: clampDateToMonth(current.selectedDate, nextVisibleMonth.getFullYear(), nextVisibleMonth.getMonth())
        };
      });
    },
    []
  );
  const monthSectionAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: monthSectionTranslateY.value }]
  }));
  const monthPanGesture = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetY([-18, 18])
        .onBegin(() => {
          monthSwipeActive.set(false);
        })
        .onUpdate((event) => {
          if (!monthPageHeightValue) return;

          const absX = Math.abs(event.translationX);
          const absY = Math.abs(event.translationY);

          if (!monthSwipeActive.value) {
            if (absY < 18 || absY <= absX * 1.35) return;
            monthSwipeActive.set(true);
          }

          const center = -monthOffset * monthPageStride;
          const min = center - monthPageStride;
          const max = center + monthPageStride;
          monthSectionTranslateY.set(Math.min(Math.max(center + event.translationY, min), max));
        })
        .onEnd((event) => {
          if (!monthPageHeightValue || !monthSwipeActive.value) return;

          const shouldMoveNext =
            event.translationY < -monthSwipeThreshold || event.velocityY < -monthSwipeVelocityThreshold;
          const shouldMovePrevious =
            event.translationY > monthSwipeThreshold || event.velocityY > monthSwipeVelocityThreshold;
          const delta = shouldMoveNext ? 1 : shouldMovePrevious ? -1 : 0;
          const center = -monthOffset * monthPageStride;
          const toValue = delta === 0 ? center : -(monthOffset + delta) * monthPageStride;

          monthSectionTranslateY.set(withSpring(
            toValue,
            { damping: 23, mass: 0.9, stiffness: 210, overshootClamping: true },
            (finished) => {
              if (!finished) return;

              if (delta === 0) {
                monthSectionTranslateY.set(center);
                return;
              }

              runOnJS(completeMonthSwipe)(delta);
            }
          ));
        })
        .onFinalize(() => {
          monthSwipeActive.set(false);
        }),
    [completeMonthSwipe, monthOffset, monthPageHeightValue, monthPageStride, monthSectionTranslateY, monthSwipeActive]
  );

  async function selectRoom(room: Room) {
    setActiveRoomId(room.id);
    await setStoredActiveRoomId(room.id);
    setSheet(null);
  }

  function openDate(date: Date) {
    setCalendarCursor((current) => ({ ...current, selectedDate: date }));
    setSheet("date");
  }

  function openNewEvent(date = selectedDate) {
    setEditingEvent(null);
    setCalendarCursor((current) => ({ ...current, selectedDate: date }));
    setSheet("editor");
  }

  function openDetail(event: CalendarEvent) {
    setDetailEvent(event);
    setSheet("detail");
  }

  function selectMonth(year: number, monthIndex: number) {
    const nextMonth = new Date(year, monthIndex, 1);

    setCalendarCursor((current) => ({
      month: nextMonth,
      monthOffset: monthsBetween(calendarAnchorMonth, nextMonth),
      selectedDate: clampDateToMonth(current.selectedDate, year, monthIndex)
    }));
    setSheet(null);
  }

  if (roomsLoading || !activeRoom) {
    return (
      <Screen>
        <View className="flex-1 items-center justify-center gap-3">
          <ActivityIndicator color={CONNECTED_COLORS.ink} />
          <Text variant="caption">Loading your rooms</Text>
        </View>
      </Screen>
    );
  }

  return (
    <Screen contentClassName="px-4 pb-28 pt-5">
      <View className="flex-1">
        <View className="flex-1 gap-4">
          <View className="flex-row items-center justify-between gap-3">
            <Pressable
              className="min-w-0 flex-1 flex-row items-center gap-3 rounded-full bg-card px-3 py-2 shadow-sm shadow-walnut/10"
              onPress={() => setSheet("rooms")}
              role="button"
            >
              <AvatarStack people={getRoomAvatars(activeRoom)} size={34} />
              <View className="min-w-0 flex-1">
                <Text numberOfLines={1} className="text-sm font-bold leading-4 text-foreground">
                  {activeRoom.name}
                </Text>
                <Text numberOfLines={1} className="text-xs leading-4 text-muted-foreground">
                  {activeRoom.memberCount === 1 ? "Solo room" : `${activeRoom.memberCount} people · Shared`}
                </Text>
              </View>
              <ChevronDown color={CONNECTED_COLORS.muted} size={17} />
            </Pressable>
            <IconButton className="h-11 w-11">
              <Bell color={CONNECTED_COLORS.ink} size={20} />
            </IconButton>
          </View>

          <View
            className="flex-1 overflow-hidden"
            onLayout={(event) => {
              const nextHeight = event.nativeEvent.layout.height;
              if (!nextHeight || nextHeight === monthPageHeightValue) return;

              setMonthPageHeightValue(nextHeight);
              monthSectionTranslateY.set(-monthOffset * (nextHeight + monthPageGap));
            }}
          >
            <GestureDetector gesture={monthPanGesture}>
              <Animated.View
                className="flex-1"
                style={[
                  {
                    height: monthPageHeightValue || undefined,
                    opacity: monthPageHeightValue ? 1 : 0
                  },
                  monthSectionAnimatedStyle
                ]}
              >
                {monthPages.map((page) => (
                  <View
                    key={page.key}
                    style={{
                      height: monthPageHeightValue || undefined,
                      left: 0,
                      position: "absolute",
                      right: 0,
                      top: page.offset * monthPageStride
                    }}
                  >
                    <MonthSectionPage
                      activeRoomName={activeRoom.name}
                      calendarError={calendar.error}
                      events={calendar.events}
                      gridDays={page.gridDays}
                      month={page.month}
                      onOpenDate={openDate}
                      onOpenMonthPicker={() => setSheet("month-picker")}
                      onRefreshCalendar={calendar.refresh}
                      onRefreshRooms={refreshRooms}
                      pageHeight={monthPageHeightValue}
                      roomsError={roomsError}
                      selectedDate={page.selectedDate}
                    />
                  </View>
                ))}
              </Animated.View>
            </GestureDetector>
          </View>
        </View>

        <View className="absolute bottom-8 right-5">
          <FloatingActionButton onPress={() => openNewEvent()}>
            <Plus color={CONNECTED_COLORS.primaryForeground} size={24} strokeWidth={2.8} />
          </FloatingActionButton>
        </View>

        <RoomSelectorSheet
          activeRoom={activeRoom}
          onClose={() => setSheet(null)}
          onRefreshRooms={refreshRooms}
          onSelectRoom={selectRoom}
          rooms={rooms}
          visible={sheet === "rooms"}
        />
        <DateScheduleSheet
          date={selectedDate}
          events={selectedEvents}
          onAdd={() => openNewEvent(selectedDate)}
          onClose={() => setSheet(null)}
          onOpenEvent={openDetail}
          visible={sheet === "date"}
        />
        <EventEditorSheet
          activeRoom={activeRoom}
          date={selectedDate}
          event={editingEvent}
          onClose={() => setSheet(null)}
          onSaved={async () => {
            setSheet("date");
            setEditingEvent(null);
            await calendar.refresh();
          }}
          visible={sheet === "editor"}
        />
        <EventDetailSheet
          event={detailEvent}
          onClose={() => setSheet(null)}
          onDelete={async () => {
            setSheet("date");
            setDetailEvent(null);
            await calendar.refresh();
          }}
          onEdit={(event) => {
            setEditingEvent(event);
            setSheet("editor");
          }}
          visible={sheet === "detail"}
        />
        {sheet === "month-picker" ? (
          <MonthPickerSheet currentMonth={month} onClose={() => setSheet(null)} onSelectMonth={selectMonth} visible />
        ) : null}
      </View>
    </Screen>
  );
}

function MonthSectionPage({
  activeRoomName,
  calendarError,
  events,
  gridDays,
  month,
  onOpenDate,
  onOpenMonthPicker,
  onRefreshCalendar,
  onRefreshRooms,
  pageHeight,
  roomsError,
  selectedDate
}: {
  activeRoomName: string;
  calendarError?: string | null;
  events: CalendarEvent[];
  gridDays: ReturnType<typeof getMonthGrid>;
  month: Date;
  onOpenDate: (date: Date) => void;
  onOpenMonthPicker: () => void;
  onRefreshCalendar: () => Promise<void>;
  onRefreshRooms: () => Promise<void>;
  pageHeight: number;
  roomsError?: string | null;
  selectedDate: Date;
}) {
  return (
    <View className="gap-4" style={{ height: pageHeight || undefined }}>
      <View className="flex-row items-end justify-between gap-3">
        <View className="min-w-0 flex-1 gap-1">
          <Pressable className="self-start" onPress={onOpenMonthPicker} role="button">
            <Text className="text-[34px] font-semibold leading-10 text-foreground">{formatMonthTitle(month)}</Text>
          </Pressable>
          <Text variant="caption">Shared plans for {activeRoomName}</Text>
        </View>
      </View>

      {calendarError || roomsError ? (
        <SoftPanel className="gap-3 bg-card py-4">
          <Text variant="section">Calendar could not load.</Text>
          <Text variant="caption">{calendarError || roomsError}</Text>
          <Button variant="secondary" onPress={calendarError ? onRefreshCalendar : onRefreshRooms}>
            <Text>Try again</Text>
          </Button>
        </SoftPanel>
      ) : null}

      <View className="flex-1 overflow-hidden rounded-[24px] border border-border bg-card shadow-sm shadow-walnut/10">
        <View className="flex-row border-b border-border bg-cream">
          {weekDays.map((day, index) => (
            <View key={`${day}-${index}`} className="h-8 items-center justify-center" style={{ width: `${100 / 7}%` }}>
              <Text className={cn("text-xs font-bold", index === 0 ? "text-clay" : "text-muted-foreground")}>{day}</Text>
            </View>
          ))}
        </View>
        <CalendarMonthGrid events={events} gridDays={gridDays} onOpenDate={onOpenDate} selectedDate={selectedDate} />
      </View>
    </View>
  );
}

function CalendarMonthGrid({
  events,
  gridDays,
  onOpenDate,
  selectedDate
}: {
  events: CalendarEvent[];
  gridDays: ReturnType<typeof getMonthGrid>;
  onOpenDate: (date: Date) => void;
  selectedDate: Date;
}) {
  return (
    <View className="flex-1">
      {Array.from({ length: 6 }, (_, rowIndex) => (
        <View key={rowIndex} className="flex-1 flex-row">
          {gridDays.slice(rowIndex * 7, rowIndex * 7 + 7).map((day) => {
            const dayEvents = eventsForDate(events, day.date);
            const selected = toDateKey(selectedDate) === day.key;

            return (
              <Pressable
                key={day.key}
                className={cn("min-w-0 flex-1 border-b border-r border-border/70 p-1.5", selected && "bg-secondary")}
                onPress={() => onOpenDate(day.date)}
                role="button"
              >
                <View className="flex-row items-center justify-between">
                  <Text
                    className={cn(
                      "text-xs font-bold",
                      day.inMonth ? "text-foreground" : "text-muted-foreground/50",
                      day.isToday && "text-clay"
                    )}
                  >
                    {day.day}
                  </Text>
                  {day.isToday ? <View className="h-1.5 w-1.5 rounded-full bg-clay" /> : null}
                </View>
                <View className="mt-1 gap-1">
                  {dayEvents.slice(0, 2).map((event) => (
                    <View
                      key={event.instanceId}
                      className="h-4 justify-center rounded-full px-1.5"
                      style={{ backgroundColor: hexToRgba(event.sourceRoomColor, event.isOverlay ? 0.18 : 0.28) }}
                    >
                      <Text numberOfLines={1} className="text-[10px] font-bold leading-3 text-foreground">
                        {event.title}
                      </Text>
                    </View>
                  ))}
                  {dayEvents.length > 2 ? (
                    <Text numberOfLines={1} className="text-[10px] font-bold leading-3 text-muted-foreground">
                      +{dayEvents.length - 2}
                    </Text>
                  ) : null}
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

function MonthPickerSheet({
  currentMonth,
  onClose,
  onSelectMonth,
  visible
}: {
  currentMonth: Date;
  onClose: () => void;
  onSelectMonth: (year: number, monthIndex: number) => void;
  visible: boolean;
}) {
  const [displayYear, setDisplayYear] = useState(currentMonth.getFullYear());

  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <View className="gap-5">
        <SheetHeader title="Choose month" subtitle={String(displayYear)} onClose={onClose} />
        <View className="flex-row items-center justify-between rounded-[22px] border border-border bg-card p-2">
          <IconButton className="h-10 w-10" onPress={() => setDisplayYear((year) => year - 1)}>
            <ChevronLeft color={CONNECTED_COLORS.ink} size={18} />
          </IconButton>
          <Text className="text-lg font-bold leading-6 text-foreground">{displayYear}</Text>
          <IconButton className="h-10 w-10" onPress={() => setDisplayYear((year) => year + 1)}>
            <ChevronRight color={CONNECTED_COLORS.ink} size={18} />
          </IconButton>
        </View>
        <View className="gap-2">
          {Array.from({ length: 4 }, (_, rowIndex) => (
            <View key={rowIndex} className="flex-row gap-2">
              {monthNames.slice(rowIndex * 3, rowIndex * 3 + 3).map((monthName, offset) => {
                const monthIndex = rowIndex * 3 + offset;
                const selected = displayYear === currentMonth.getFullYear() && monthIndex === currentMonth.getMonth();

                return (
                  <Pressable
                    key={monthName}
                    className={cn(
                      "h-14 flex-1 items-center justify-center rounded-[18px] border",
                      selected ? "border-foreground bg-secondary" : "border-border bg-card"
                    )}
                    onPress={() => onSelectMonth(displayYear, monthIndex)}
                    role="button"
                  >
                    <Text className={cn("text-sm font-bold leading-5", selected ? "text-foreground" : "text-muted-foreground")}>
                      {monthName}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
      </View>
    </BottomSheet>
  );
}

function RoomSelectorSheet({
  activeRoom,
  onClose,
  onRefreshRooms,
  onSelectRoom,
  rooms,
  visible
}: {
  activeRoom: Room;
  onClose: () => void;
  onRefreshRooms: () => Promise<void>;
  onSelectRoom: (room: Room) => Promise<void>;
  rooms: Room[];
  visible: boolean;
}) {
  const [savingOverlayId, setSavingOverlayId] = useState("");
  const isSolo = activeRoom.memberCount === 1;
  const overlayTargets = rooms.filter((room) => room.id !== activeRoom.id);

  async function toggleOverlay(roomId: string) {
    if (!isSolo || savingOverlayId) return;

    setSavingOverlayId(roomId);
    const enabled = activeRoom.overlayRoomIds.includes(roomId);
    const overlayRoomIds = enabled
      ? activeRoom.overlayRoomIds.filter((overlayRoomId) => overlayRoomId !== roomId)
      : [...activeRoom.overlayRoomIds, roomId];

    try {
      await updateRoomSettings(activeRoom.id, { overlayRoomIds });
      await onRefreshRooms();
    } finally {
      setSavingOverlayId("");
    }
  }

  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <View className="gap-5">
        <SheetHeader title="My rooms" subtitle="Switch relationship calendars" onClose={onClose} />
        <View className="gap-3">
          {rooms.map((room) => {
            const selected = room.id === activeRoom.id;

            return (
              <Pressable
                key={room.id}
                className={cn(
                  "flex-row items-center gap-3 rounded-[22px] border p-3",
                  selected ? "border-foreground bg-secondary" : "border-border bg-card"
                )}
                onPress={() => onSelectRoom(room)}
                role="button"
              >
                <View className="h-11 w-11 rounded-2xl" style={{ backgroundColor: room.color }} />
                <View className="min-w-0 flex-1 gap-1">
                  <Text numberOfLines={1} className="text-base font-bold leading-5 text-foreground">
                    {room.name}
                  </Text>
                  <Text className="text-xs font-semibold leading-4 text-muted-foreground">
                    {room.memberCount === 1 ? "Solo calendar" : `${room.memberCount} people`}
                  </Text>
                </View>
                {selected ? <Check color={CONNECTED_COLORS.ink} size={20} /> : null}
              </Pressable>
            );
          })}
        </View>

        {isSolo && overlayTargets.length > 0 ? (
          <View className="gap-3">
            <View className="flex-row items-center gap-2">
              <Layers color={CONNECTED_COLORS.walnut} size={16} />
              <Text variant="label">Overlay rooms</Text>
            </View>
            {overlayTargets.map((room) => (
              <View key={room.id} className="flex-row items-center gap-3 rounded-[18px] border border-border bg-cream px-3 py-2">
                <View className="h-8 w-8 rounded-xl" style={{ backgroundColor: room.color }} />
                <View className="min-w-0 flex-1">
                  <Text numberOfLines={1} className="text-sm font-bold leading-5 text-foreground">
                    {room.name}
                  </Text>
                </View>
                <Switch
                  disabled={Boolean(savingOverlayId)}
                  onValueChange={() => toggleOverlay(room.id)}
                  thumbColor={CONNECTED_COLORS.white}
                  trackColor={{ false: CONNECTED_COLORS.paperSoft, true: CONNECTED_COLORS.sage }}
                  value={activeRoom.overlayRoomIds.includes(room.id)}
                />
              </View>
            ))}
          </View>
        ) : null}

        <Button variant="secondary" onPress={() => router.push("/create-room" as never)}>
          <Plus color={CONNECTED_COLORS.ink} size={18} />
          <Text>Create a new room</Text>
        </Button>
      </View>
    </BottomSheet>
  );
}

function DateScheduleSheet({
  date,
  events,
  onAdd,
  onClose,
  onOpenEvent,
  visible
}: {
  date: Date;
  events: CalendarEvent[];
  onAdd: () => void;
  onClose: () => void;
  onOpenEvent: (event: CalendarEvent) => void;
  visible: boolean;
}) {
  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <View className="gap-5">
        <SheetHeader title={formatDayTitle(date)} subtitle={`${events.length} plans`} onClose={onClose} />
        {events.length === 0 ? (
          <View className="items-center gap-4 rounded-[24px] border border-dashed border-border bg-cream px-5 py-8">
            <CalendarDays color={CONNECTED_COLORS.walnut} size={30} />
            <View className="items-center gap-1">
              <Text className="text-base font-bold leading-5 text-foreground">No plans for this date</Text>
              <Text className="text-center text-xs font-semibold leading-5 text-muted-foreground">
                Add one to keep this room&apos;s calendar complete.
              </Text>
            </View>
            <Button onPress={onAdd}>
              <Plus color={CONNECTED_COLORS.primaryForeground} size={18} />
              <Text>Add plan</Text>
            </Button>
          </View>
        ) : (
          <View className="gap-3">
            {events.map((event) => (
              <Pressable
                key={event.instanceId}
                className="flex-row gap-3 rounded-[22px] border border-border bg-card p-3"
                onPress={() => onOpenEvent(event)}
                role="button"
              >
                <View className="mt-1 h-10 w-1.5 rounded-full" style={{ backgroundColor: event.sourceRoomColor }} />
                <View className="min-w-0 flex-1 gap-1">
                  <View className="flex-row items-center gap-2">
                    <Text numberOfLines={1} className="min-w-0 flex-1 text-base font-bold leading-5 text-foreground">
                      {event.title}
                    </Text>
                    {event.isOverlay ? <StatusLabel tone="blue">Overlay</StatusLabel> : null}
                  </View>
                  <Text numberOfLines={1} className="text-xs font-semibold leading-4 text-muted-foreground">
                    {formatEventTime(event)} · {event.sourceRoomName}
                  </Text>
                  {event.reminders.length > 0 ? (
                    <View className="flex-row items-center gap-1">
                      <AlarmClock color={CONNECTED_COLORS.muted} size={13} />
                      <Text className="text-[11px] font-semibold leading-4 text-muted-foreground">{event.reminders.length} reminder</Text>
                    </View>
                  ) : null}
                </View>
              </Pressable>
            ))}
            <Button variant="secondary" onPress={onAdd}>
              <Plus color={CONNECTED_COLORS.ink} size={18} />
              <Text>Add plan</Text>
            </Button>
          </View>
        )}
      </View>
    </BottomSheet>
  );
}

type EventEditorSheetProps = {
  activeRoom: Room;
  date: Date;
  event: CalendarEvent | null;
  onClose: () => void;
  onSaved: () => Promise<void>;
  visible: boolean;
};

function EventEditorSheet(props: EventEditorSheetProps) {
  if (!props.visible) return null;

  return <EventEditorSheetContent key={`${props.event?.id ?? "new"}-${toDateKey(props.date)}`} {...props} />;
}

function EventEditorSheetContent({ activeRoom, date, event, onClose, onSaved, visible }: EventEditorSheetProps) {
  const start = event ? new Date(event.startAt) : defaultStart(date);
  const end = event ? new Date(event.endAt) : defaultEnd(date);
  const [title, setTitle] = useState(event?.title ?? "");
  const [description, setDescription] = useState(event?.description ?? "");
  const [allDay, setAllDay] = useState(event?.allDay ?? false);
  const [startDate, setStartDate] = useState(formatDateInput(start));
  const [startTime, setStartTime] = useState(formatTimeInput(start));
  const [endDate, setEndDate] = useState(formatDateInput(end));
  const [endTime, setEndTime] = useState(formatTimeInput(end));
  const [repeatFrequency, setRepeatFrequency] = useState<RepeatFrequency>(event?.repeatFrequency ?? "none");
  const [reminders, setReminders] = useState<ReminderPreset[]>(event?.reminders ?? []);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function submit() {
    if (saving) return;

    const payload = buildEventInput({
      activeRoom,
      allDay,
      description,
      endDate,
      endTime,
      reminders,
      repeatFrequency,
      startDate,
      startTime,
      title
    });

    if ("error" in payload) {
      setError(payload.error);
      return;
    }

    setSaving(true);
    setError("");

    try {
      if (event) {
        await updateCalendarEvent(event.id, payload.input);
      } else {
        await createCalendarEvent(payload.input);
      }

      await onSaved();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save this plan.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View className="gap-5">
            <SheetHeader title={event ? "Edit plan" : "New plan"} subtitle={activeRoom.name} onClose={onClose} />

            <View className="gap-3">
              <Field label="Title" onChangeText={setTitle} placeholder="Dinner together" value={title} />
              <View className="gap-2">
                <Text variant="label">Description</Text>
                <TextInput
                  className="min-h-20 rounded-2xl border border-border bg-card px-4 py-3 text-base leading-5 text-foreground"
                  multiline
                  onChangeText={setDescription}
                  placeholder="Optional note"
                  placeholderTextColor={CONNECTED_COLORS.muted}
                  textAlignVertical="top"
                  value={description}
                />
              </View>

              <View className="flex-row items-center justify-between rounded-[18px] border border-border bg-card px-4 py-3">
                <View className="flex-row items-center gap-2">
                  <CalendarDays color={CONNECTED_COLORS.walnut} size={17} />
                  <Text variant="label">All day</Text>
                </View>
                <Switch
                  onValueChange={setAllDay}
                  thumbColor={CONNECTED_COLORS.white}
                  trackColor={{ false: CONNECTED_COLORS.paperSoft, true: CONNECTED_COLORS.sage }}
                  value={allDay}
                />
              </View>

              <View className="flex-row gap-3">
                <Field className="flex-1" label="Start date" onChangeText={setStartDate} placeholder="2026-06-07" value={startDate} />
                {!allDay ? <Field className="w-28" label="Time" onChangeText={setStartTime} placeholder="18:30" value={startTime} /> : null}
              </View>
              <View className="flex-row gap-3">
                <Field className="flex-1" label="End date" onChangeText={setEndDate} placeholder="2026-06-07" value={endDate} />
                {!allDay ? <Field className="w-28" label="Time" onChangeText={setEndTime} placeholder="20:00" value={endTime} /> : null}
              </View>

              <View className="gap-2">
                <View className="flex-row items-center gap-2">
                  <Repeat2 color={CONNECTED_COLORS.walnut} size={16} />
                  <Text variant="label">Repeat</Text>
                </View>
                <View className="flex-row flex-wrap gap-2">
                  {repeatOptions.map((option) => (
                    <Chip
                      key={option.value}
                      label={option.label}
                      selected={repeatFrequency === option.value}
                      onPress={() => setRepeatFrequency(option.value)}
                    />
                  ))}
                </View>
              </View>

              <View className="gap-2">
                <View className="flex-row items-center gap-2">
                  <AlarmClock color={CONNECTED_COLORS.walnut} size={16} />
                  <Text variant="label">Reminder</Text>
                </View>
                <View className="flex-row flex-wrap gap-2">
                  {reminderOptions.map((option) => (
                    <Chip
                      key={option.value}
                      label={option.label}
                      selected={reminders.includes(option.value)}
                      onPress={() =>
                        setReminders((current) =>
                          current.includes(option.value)
                            ? current.filter((reminder) => reminder !== option.value)
                            : [...current, option.value]
                        )
                      }
                    />
                  ))}
                </View>
              </View>

              {error ? (
                <View className="rounded-[18px] border border-destructive/50 bg-card px-4 py-3">
                  <Text className="text-sm font-semibold leading-5 text-destructive">{error}</Text>
                </View>
              ) : null}

              <Button className="h-[52px]" disabled={saving} onPress={submit}>
                {saving ? <ActivityIndicator color={CONNECTED_COLORS.primaryForeground} /> : <Text>{event ? "Save changes" : "Create plan"}</Text>}
              </Button>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </BottomSheet>
  );
}

type EventDetailSheetProps = {
  event: CalendarEvent | null;
  onClose: () => void;
  onDelete: () => Promise<void>;
  onEdit: (event: CalendarEvent) => void;
  visible: boolean;
};

function EventDetailSheet(props: EventDetailSheetProps) {
  if (!props.visible || !props.event) return null;

  return <EventDetailSheetContent key={props.event.instanceId} {...props} event={props.event} />;
}

function EventDetailSheetContent({
  event,
  onClose,
  onDelete,
  onEdit,
  visible
}: Omit<EventDetailSheetProps, "event"> & { event: CalendarEvent }) {
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState("");

  async function remove() {
    if (!event || deleting) return;

    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }

    setDeleting(true);
    setError("");

    try {
      await deleteCalendarEvent(event.id);
      await onDelete();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Could not delete this plan.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <View className="gap-5">
        <SheetHeader title={event.title} subtitle={formatEventTime(event)} onClose={onClose} />
        <View className="gap-3 rounded-[24px] border border-border bg-card p-4">
          <View className="flex-row items-center gap-2">
            <View className="h-4 w-4 rounded-full" style={{ backgroundColor: event.sourceRoomColor }} />
            <Text className="text-sm font-bold leading-5 text-foreground">{event.sourceRoomName}</Text>
            {event.isOverlay ? <StatusLabel tone="blue">Read only</StatusLabel> : null}
          </View>
          <View className="flex-row items-center gap-2">
            <Clock color={CONNECTED_COLORS.muted} size={16} />
            <Text className="text-sm font-semibold leading-5 text-muted-foreground">{formatEventTime(event)}</Text>
          </View>
          {event.description ? <Text className="text-sm font-semibold leading-6 text-foreground">{event.description}</Text> : null}
          {event.repeatFrequency !== "none" ? (
            <Text className="text-xs font-semibold uppercase leading-4 text-muted-foreground">{event.repeatFrequency}</Text>
          ) : null}
        </View>

        {error ? (
          <View className="rounded-[18px] border border-destructive/50 bg-card px-4 py-3">
            <Text className="text-sm font-semibold leading-5 text-destructive">{error}</Text>
          </View>
        ) : null}

        {event.canEdit ? (
          <View className="flex-row gap-3">
            <Button className="flex-1" variant="secondary" onPress={() => onEdit(event)}>
              <Edit3 color={CONNECTED_COLORS.ink} size={17} />
              <Text>Edit</Text>
            </Button>
            <Button className="flex-1" variant="destructive" disabled={deleting} onPress={remove}>
              {deleting ? <ActivityIndicator color={CONNECTED_COLORS.primaryForeground} /> : <Trash2 color={CONNECTED_COLORS.primaryForeground} size={17} />}
              <Text>{confirmDelete ? "Confirm" : "Delete"}</Text>
            </Button>
          </View>
        ) : null}
      </View>
    </BottomSheet>
  );
}

function BottomSheet({ children, onClose, visible }: { children: ReactNode; onClose: () => void; visible: boolean }) {
  return (
    <Modal animationType="slide" onRequestClose={onClose} transparent visible={visible}>
      <View className="flex-1 justify-end bg-ink/30">
        <Pressable className="flex-1" onPress={onClose} />
        <View className="max-h-[86%] rounded-t-[32px] border border-border bg-background px-5 pb-7 pt-3 shadow-lg shadow-walnut/20">
          <View className="mb-4 items-center">
            <View className="h-1.5 w-11 rounded-full bg-line" />
          </View>
          {children}
        </View>
      </View>
    </Modal>
  );
}

function SheetHeader({ onClose, subtitle, title }: { onClose: () => void; subtitle: string; title: string }) {
  return (
    <View className="flex-row items-start justify-between gap-3">
      <View className="min-w-0 flex-1 gap-1">
        <Text numberOfLines={2} className="text-xl font-bold leading-6 text-foreground">
          {title}
        </Text>
        <Text numberOfLines={1} className="text-xs font-semibold leading-4 text-muted-foreground">
          {subtitle}
        </Text>
      </View>
      <IconButton className="h-10 w-10" onPress={onClose}>
        <X color={CONNECTED_COLORS.ink} size={18} />
      </IconButton>
    </View>
  );
}

function Field({
  className,
  label,
  onChangeText,
  placeholder,
  value
}: {
  className?: string;
  label: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  value: string;
}) {
  return (
    <View className={cn("gap-2", className)}>
      <Text variant="label">{label}</Text>
      <TextInput
        className="h-12 rounded-2xl border border-border bg-card px-4 text-base font-semibold leading-5 text-foreground"
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={CONNECTED_COLORS.muted}
        value={value}
      />
    </View>
  );
}

function Chip({ label, onPress, selected }: { label: string; onPress: () => void; selected: boolean }) {
  return (
    <Pressable
      className={cn("rounded-full border px-3 py-2", selected ? "border-foreground bg-card" : "border-border bg-secondary")}
      onPress={onPress}
      role="button"
    >
      <Text className={cn("text-xs font-bold leading-4", selected ? "text-foreground" : "text-muted-foreground")}>{label}</Text>
    </Pressable>
  );
}

function getRoomAvatars(room: Room) {
  return Array.from({ length: Math.min(Math.max(room.memberCount, 1), 3) }, (_, index) => ({
    initials: index === 0 ? room.name.slice(0, 1).toUpperCase() : String(index + 1),
    color: [room.color, CONNECTED_COLORS.sage, CONNECTED_COLORS.amber][index] ?? CONNECTED_COLORS.blue
  }));
}

function buildEventInput(input: {
  activeRoom: Room;
  allDay: boolean;
  description: string;
  endDate: string;
  endTime: string;
  reminders: ReminderPreset[];
  repeatFrequency: RepeatFrequency;
  startDate: string;
  startTime: string;
  title: string;
}): { input: CalendarEventInput } | { error: string } {
  const title = input.title.trim();

  if (!title) {
    return { error: "Title is required." };
  }

  const startAt = parseDateTime(input.startDate, input.allDay ? "00:00" : input.startTime);
  const endAt = parseDateTime(input.endDate, input.allDay ? "23:59" : input.endTime);

  if (!startAt || !endAt) {
    return { error: "Use date as YYYY-MM-DD and time as HH:mm." };
  }

  if (endAt < startAt) {
    return { error: "End must not be before start." };
  }

  return {
    input: {
      roomId: input.activeRoom.id,
      title,
      description: input.description.trim() || null,
      startAt: startAt.toISOString(),
      endAt: endAt.toISOString(),
      allDay: input.allDay,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
      repeatFrequency: input.repeatFrequency,
      reminders: input.reminders
    }
  };
}

function parseDateTime(dateValue: string, timeValue: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateValue) || !/^\d{2}:\d{2}$/.test(timeValue)) return null;

  const [year, month, day] = dateValue.split("-").map(Number);
  const [hour, minute] = timeValue.split(":").map(Number);

  if (!year || !month || !day || hour === undefined || minute === undefined) return null;

  const date = new Date(year, month - 1, day, hour, minute, 0, 0);
  return Number.isNaN(date.getTime()) ? null : date;
}

function defaultStart(date: Date) {
  const start = new Date(date);
  start.setHours(18, 0, 0, 0);
  return start;
}

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function clampDateToMonth(date: Date, year: number, monthIndex: number) {
  const lastDay = new Date(year, monthIndex + 1, 0).getDate();
  const next = new Date(date);
  next.setFullYear(year, monthIndex, Math.min(date.getDate(), lastDay));
  return next;
}

function monthsBetween(from: Date, to: Date) {
  return (to.getFullYear() - from.getFullYear()) * 12 + to.getMonth() - from.getMonth();
}

function defaultEnd(date: Date) {
  const end = new Date(date);
  end.setHours(19, 0, 0, 0);
  return end;
}

function formatDateInput(date: Date) {
  return toDateKey(date);
}

function formatTimeInput(date: Date) {
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

function hexToRgba(hex: string, alpha: number) {
  const normalized = hex.replace("#", "");
  const value = normalized.length === 3 ? normalized.split("").map((part) => part + part).join("") : normalized;
  const red = Number.parseInt(value.slice(0, 2), 16);
  const green = Number.parseInt(value.slice(2, 4), 16);
  const blue = Number.parseInt(value.slice(4, 6), 16);

  if ([red, green, blue].some((channel) => Number.isNaN(channel))) return CONNECTED_COLORS.secondary;

  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
}
