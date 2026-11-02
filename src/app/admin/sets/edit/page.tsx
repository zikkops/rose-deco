import { Suspense } from "react";
import { ProductEditor } from "@/components/admin/ProductEditor";

export const metadata = { title: "Edit set" };

// ?id=<setId> edits a set; no id creates a new one.
export default function EditSetPage() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-linen" />}>
      <ProductEditor kind="set" />
    </Suspense>
  );
}
