import { ProductsAdmin } from "@/components/admin/ProductsAdmin";

// Admin pages render only after login (AdminShell), so skip Next.js's instant-navigation dev check.
export const instant = false;

export const metadata = { title: "Products" };

export default function ProductsPage() {
  return <ProductsAdmin />;
}
