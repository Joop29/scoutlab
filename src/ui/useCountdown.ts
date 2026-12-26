import { useEffect, useEffectEvent, useState } from "react";

const TICK_MS = 100;

/** Seconds left. Compares clock times, because browsers slow timers in background tabs. */
export function useCountdown(seconds: number, onDone: () => void): number {
  const [left, setLeft] = useState(seconds);
  const finish = useEffectEvent(onDone);

  useEffect(() => {
    const deadline = Date.now() + seconds * 1000;
    const check = () => {
      const remaining = Math.max(0, (deadline - Date.now()) / 1000);
      setLeft(remaining);
      if (remaining === 0) finish();
    };
    const timer = setInterval(check, TICK_MS);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [seconds]);

  return left;
}
