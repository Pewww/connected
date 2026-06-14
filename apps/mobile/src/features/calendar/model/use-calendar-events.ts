import { useCallback, useEffect, useMemo, useState } from "react";
import type { CalendarEvent } from "@/entities/calendar-event/model";
import { getMonthWindowRange } from "./calendar-utils";
import { getCalendarEvents } from "./calendar-api";

interface CalendarEventsState {
  events: CalendarEvent[];
  loading: boolean;
  error: string;
}

export function useCalendarEvents(roomId: string | undefined, month: Date, overscanMonths = 0) {
  const [state, setState] = useState<CalendarEventsState>({
    events: [],
    loading: false,
    error: ""
  });
  const range = useMemo(() => getMonthWindowRange(month, overscanMonths), [month, overscanMonths]);

  const refresh = useCallback(async () => {
    if (!roomId) {
      setState({ events: [], loading: false, error: "" });
      return;
    }

    setState((current) => ({ ...current, loading: true, error: "" }));

    try {
      const result = await getCalendarEvents({ roomId, from: range.from, to: range.to });
      setState({ events: result.events, loading: false, error: "" });
    } catch (error) {
      setState((current) => ({
        ...current,
        loading: false,
        error: error instanceof Error ? error.message : "Could not load calendar."
      }));
    }
  }, [range.from, range.to, roomId]);

  useEffect(() => {
    let active = true;

    if (!roomId) {
      setState({ events: [], loading: false, error: "" });
      return () => {
        active = false;
      };
    }

    setState((current) => ({ ...current, loading: true, error: "" }));

    void getCalendarEvents({ roomId, from: range.from, to: range.to })
      .then((result) => {
        if (active) setState({ events: result.events, loading: false, error: "" });
      })
      .catch((error) => {
        if (!active) return;
        setState((current) => ({
          ...current,
          loading: false,
          error: error instanceof Error ? error.message : "Could not load calendar."
        }));
      });

    return () => {
      active = false;
    };
  }, [range.from, range.to, roomId]);

  return {
    ...state,
    refresh
  };
}
