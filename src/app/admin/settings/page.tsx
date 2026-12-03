import { SettingsAdmin } from "@/components/admin/SettingsAdmin";

// Admin pages render only after login (AdminShell), so skip Next.js's instant-navigation dev check.
export const instant = false;

export const metadata = { title: "Settings" };

export default function SettingsPage() {
  return <SettingsAdmin />;
}
