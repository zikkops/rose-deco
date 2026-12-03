import { Dashboard } from "@/components/admin/Dashboard";

// Admin pages render only after login (AdminShell), so skip Next.js's instant-navigation dev check.
export const instant = false;

export const metadata = { title: "Dashboard" };

export default function DashboardPage() {
  return <Dashboard />;
}
