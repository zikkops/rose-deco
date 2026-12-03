import { CategoriesAdmin } from "@/components/admin/CategoriesAdmin";

// Admin pages render only after login (AdminShell), so skip Next.js's instant-navigation dev check.
export const instant = false;

export const metadata = { title: "Categories" };

export default function CategoriesPage() {
  return <CategoriesAdmin />;
}
