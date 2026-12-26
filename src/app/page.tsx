"use client";

import dynamic from "next/dynamic";

// The lobby depends on the address and on chance, so there is nothing to prerender.
const App = dynamic(() => import("@/ui/App").then((m) => m.App), {
  ssr: false,
  loading: () => <main className="page">Dealing a lobby…</main>,
});

export default function Home() {
  return <App />;
}
