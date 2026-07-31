import type { Metadata } from "next";
import { absoluteUrl } from "@/lib/site";
import ProDashboard from "@/components/ProDashboard";

export const metadata: Metadata = {
  title: "Pro Dashboard — Naili",
  description: "Respond to matched leads fast, track your performance. Free leads, no lead fees, no bidding.",
  robots: { index: false },
  alternates: { canonical: absoluteUrl("/pro/dashboard") },
};

export default function ProDashboardPage() {
  return (
    <div className="min-h-screen bg-canvas">
      <ProDashboard />
    </div>
  );
}
