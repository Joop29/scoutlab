import Link from "next/link";

export function Header() {
  return (
    <header className="header">
      {/* A full page load. Next's link would change the address but keep the current drill on screen. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a href="/" className="wordmark">
        ScoutLab
      </a>
      {/* Preloading asks for a file the static export doesn't write, which logs a 404. */}
      <Link href="/report" prefetch={false}>
        Your report
      </Link>
    </header>
  );
}
