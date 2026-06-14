import { useCallback, useEffect, useState } from "react";
import type { UserProfile } from "@/entities/profile/model";
import { getProfile } from "./profile-api";

interface ProfileState {
  profile: UserProfile | null;
  status: "idle" | "loading" | "ready";
  userId: string | null;
}

export function useProfile(userId?: string) {
  const [state, setState] = useState<ProfileState>({
    profile: null,
    status: "idle",
    userId: null
  });

  const refresh = useCallback(async () => {
    if (!userId) {
      setState({ profile: null, status: "idle", userId: null });
      return;
    }

    setState((current) => ({ ...current, status: "loading", userId }));
    try {
      const result = await getProfile();
      setState({ profile: result.profile, status: "ready", userId });
    } catch {
      setState({ profile: null, status: "ready", userId });
    }
  }, [userId]);

  useEffect(() => {
    let active = true;

    if (!userId) {
      return () => {
        active = false;
      };
    }

    void getProfile()
      .then((result) => {
        if (active) setState({ profile: result.profile, status: "ready", userId });
      })
      .catch(() => {
        if (active) setState({ profile: null, status: "ready", userId });
      });

    return () => {
      active = false;
    };
  }, [userId]);

  const loading = Boolean(userId) && (state.status !== "ready" || state.userId !== userId);
  const profile = state.userId === userId ? state.profile : null;

  return {
    profile,
    loading,
    refresh,
    setProfile: (profileValue: UserProfile | null) =>
      setState({ profile: profileValue, status: "ready", userId: userId ?? null })
  };
}
