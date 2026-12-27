"use client";

import dynamic from "next/dynamic";

// Saved drills only exist in the browser, so there is nothing to prerender.
const Report = dynamic(() => import("@/ui/Report").then((m) => m.Report), {
  ssr: false,
  loading: () => <main className="page">Reading your drills…</main>,
});

export default function ReportPage() {
  return <Report />;
}
