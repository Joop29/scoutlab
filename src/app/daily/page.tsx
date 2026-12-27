import type { Metadata } from "next";
import { DailyLoader } from "@/ui/DailyLoader";

export const metadata: Metadata = { title: "Daily Lobby | ScoutLab" };

export default function DailyPage() {
  return <DailyLoader />;
}
