import type { Metadata } from "next";
import { ReportLoader } from "@/ui/ReportLoader";

export const metadata: Metadata = { title: "Your report | ScoutLab" };

export default function ReportPage() {
  return <ReportLoader />;
}
