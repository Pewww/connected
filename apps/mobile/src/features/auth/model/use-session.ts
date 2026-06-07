import { useCallback, useEffect, useState } from "react";
import { authClient } from "@/shared/api/auth-client";
import type { User } from "@/entities/user/model";

interface SessionState {
  user: User | null;
  loading: boolean;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
}

export function useSession(): SessionState {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const result = await authClient.getSession();
      const data = (result as { data?: { user?: User } }).data;
      setUser(data?.user ?? null);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    await authClient.signOut();
    await refresh();
  }, [refresh]);

  useEffect(() => {
    let active = true;

    void authClient
      .getSession()
      .then((result) => {
        if (!active) return;
        const data = (result as { data?: { user?: User } }).data;
        setUser(data?.user ?? null);
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return { user, loading, refresh, signOut };
}
