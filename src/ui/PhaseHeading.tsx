import { useEffect, useRef, type ReactNode } from "react";

/** Takes focus when a new step opens, so keyboard and screen reader users land at its start. */
export function PhaseHeading({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    window.scrollTo?.(0, 0);
    ref.current?.focus({ preventScroll: true });
  }, []);
  return (
    <h1 ref={ref} tabIndex={-1} className="phase-heading">
      {children}
    </h1>
  );
}
