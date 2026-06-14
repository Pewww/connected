import { useCallback, useEffect, useState } from "react";
import type { Room } from "@/entities/room/model";
import { getRooms } from "./room-api";

interface RoomsState {
  rooms: Room[];
  status: "idle" | "loading" | "ready";
  error: string;
  userId: string | null;
}

export function useRooms(userId?: string, enabled = true) {
  const [state, setState] = useState<RoomsState>({
    rooms: [],
    status: "idle",
    error: "",
    userId: null
  });

  const refresh = useCallback(async () => {
    if (!userId || !enabled) {
      setState({ rooms: [], status: "idle", error: "", userId: null });
      return;
    }

    setState((current) => ({ ...current, status: "loading", error: "", userId }));

    try {
      const result = await getRooms();
      setState({ rooms: result.rooms, status: "ready", error: "", userId });
    } catch (error) {
      setState({
        rooms: [],
        status: "ready",
        error: error instanceof Error ? error.message : "Could not load rooms.",
        userId
      });
    }
  }, [enabled, userId]);

  useEffect(() => {
    let active = true;

    if (!userId || !enabled) {
      return () => {
        active = false;
      };
    }

    void getRooms()
      .then((result) => {
        if (active) setState({ rooms: result.rooms, status: "ready", error: "", userId });
      })
      .catch((error) => {
        if (!active) return;
        setState({
          rooms: [],
          status: "ready",
          error: error instanceof Error ? error.message : "Could not load rooms.",
          userId
        });
      });

    return () => {
      active = false;
    };
  }, [enabled, userId]);

  const loading = Boolean(userId && enabled) && (state.status !== "ready" || state.userId !== userId);
  const rooms = state.userId === userId ? state.rooms : [];
  const error = state.userId === userId ? state.error : "";

  return {
    rooms,
    loading,
    error,
    refresh
  };
}
