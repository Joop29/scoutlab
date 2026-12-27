"use client";

import dynamic from "next/dynamic";

// Saved drills only exist in the browser, so there is nothing to prerender.
export const ReportLoader = dynamic(() => import("./Report").then((m) => m.Report), {
  ssr: false,
  loading: () => <main className="page">Reading your drills…</main>,
});
