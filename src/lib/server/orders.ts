import type { Order } from "@/lib/store";

// Server-side read of ONE order by its id (Firestore REST API).
// Firestore rules allow getting a single order by its id (ids are long and random, so only
// someone who was given the id — the customer, through their email — can open it).
// Listing orders stays admins-only.

const BASE = "https://firestore.googleapis.com/v1/projects/rose-deco/databases/(default)/documents";
const API_KEY = "AIzaSyBOdq0HFbfm8uwFaDtDZQr1myPiuidBF0I";

type Value = {
  stringValue?: string;
  integerValue?: string;
  doubleValue?: number;
  booleanValue?: boolean;
  nullValue?: null;
  timestampValue?: string;
  arrayValue?: { values?: Value[] };
  mapValue?: { fields?: Record<string, Value> };
};

function decode(v: Value): unknown {
  if ("stringValue" in v) return v.stringValue;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return v.doubleValue;
  if ("booleanValue" in v) return v.booleanValue;
  if ("timestampValue" in v) return v.timestampValue;
  if ("arrayValue" in v) return (v.arrayValue?.values ?? []).map(decode);
  if ("mapValue" in v) return decodeFields(v.mapValue?.fields ?? {});
  return null;
}
const decodeFields = (fields: Record<string, Value>) => Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, decode(v)]));

/** The order with this id, or null if there isn't one. */
export async function fetchOrder(id: string): Promise<Order | null> {
  if (!/^[A-Za-z0-9]{10,40}$/.test(id)) return null;
  const res = await fetch(`${BASE}/orders/${id}?key=${API_KEY}`, { cache: "no-store" });
  if (!res.ok) return null;
  const json = (await res.json()) as { fields?: Record<string, Value> };
  if (!json.fields) return null;
  return { id, ...(decodeFields(json.fields) as Omit<Order, "id">) };
}
