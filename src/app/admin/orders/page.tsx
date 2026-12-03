import { OrdersAdmin } from "@/components/admin/OrdersAdmin";

// Admin pages render only after login (AdminShell), so skip Next.js's instant-navigation dev check.
export const instant = false;

export const metadata = { title: "Orders" };

export default function OrdersPage() {
  return <OrdersAdmin />;
}
