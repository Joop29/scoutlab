"use client";

import dynamic from "next/dynamic";

// The date and saved drills only exist in the browser, so there is nothing to prerender.
export const DailyLoader = dynamic(() => import("./Daily").then((m) => m.Daily), {
  ssr: false,
  loading: () => <main className="page">Setting up today’s lobby…</main>,
});
