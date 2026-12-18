"use client";

import { Check } from "lucide-react";
import { formatPrice } from "@/lib/catalog";

/** Cushion covers: a big on/off button to get the cushion inside too, for a little more. */
export function InsertToggle({ on, price, onChange, large }: { on: boolean; price: number; onChange: (v: boolean) => void; large?: boolean }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!on)}
      aria-pressed={on}
      className={`mt-6 flex w-full items-center gap-4 border-2 p-4 text-left transition ${on ? "border-ink bg-linen/60" : "border-sand hover:border-stone"}`}
    >
      <span className={`flex size-7 shrink-0 items-center justify-center border-2 ${on ? "border-ink bg-ink text-ivory" : "border-stone"}`}>
        {on && <Check className="size-5" />}
      </span>
      <span className="flex-1">
        <span className={`block font-medium ${large ? "text-lg" : "text-base"}`}>Add the cushion insert</span>
        <span className="block text-sm text-taupe">Get the cushion itself, not just the cover</span>
      </span>
      <span className="text-base font-medium whitespace-nowrap">+ {formatPrice(price)}</span>
    </button>
  );
}
