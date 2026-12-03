import { Suspense } from "react";
import { ProductEditor } from "@/components/admin/ProductEditor";

// Admin pages render only after login (AdminShell), so skip Next.js's instant-navigation dev check.
export const instant = false;

export const metadata = { title: "Edit set" };

// ?id=<setId> edits a set; no id creates a new one.
export default function EditSetPage() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-linen" />}>
      <ProductEditor kind="set" />
    </Suspense>
  );
}
