import type { Metadata } from "next";
import { OrderStatusView } from "@/components/site/OrderStatusView";

export const metadata: Metadata = { title: "Your order", robots: { index: false } };

// Orders are private and placed after build, so they all render on demand.
// Cache Components needs at least one param, hence the placeholder.
export function generateStaticParams() {
  return [{ id: "__placeholder__" }];
}

export default async function OrderPage({ params }: PageProps<"/order/[id]">) {
  const { id } = await params;
  return <OrderStatusView id={id} />;
}
