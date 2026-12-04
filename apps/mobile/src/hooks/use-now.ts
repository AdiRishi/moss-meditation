import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

const REFRESH_MS = 30_000;

/** The current time, refreshed while the screen is focused so day lines and headlines stay current. */
export function useNow() {
  const [nowMs, setNowMs] = useState(() => Date.now());
  useFocusEffect(
    useCallback(() => {
      setNowMs(Date.now());
      const interval = setInterval(() => setNowMs(Date.now()), REFRESH_MS);
      return () => clearInterval(interval);
    }, []),
  );
  return nowMs;
}
