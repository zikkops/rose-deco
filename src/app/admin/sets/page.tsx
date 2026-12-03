import { SetsAdmin } from "@/components/admin/SetsAdmin";

// Admin pages render only after login (AdminShell), so skip Next.js's instant-navigation dev check.
export const instant = false;

export const metadata = { title: "Sets" };

export default function SetsPage() {
  return <SetsAdmin />;
}
