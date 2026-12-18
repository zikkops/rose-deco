import { fetchOrder } from "@/lib/server/orders";
import { emailReady, sendOrderEmails } from "@/lib/server/order-email";

// Called by the site right after an order is placed: emails the order to the shop
// (and a copy to the customer). It only takes the order id and reads the order itself,
// and only for orders placed in the last few minutes, so it can't be used to send other emails.

const FRESH_MS = 10 * 60 * 1000;
// Each order is emailed once (per server instance)
const sent = new Set<string>();

export async function POST(request: Request) {
  let id = "";
  try {
    id = String(((await request.json()) as { id?: unknown }).id ?? "");
  } catch {}
  const order = await fetchOrder(id);
  if (!order) return Response.json({ error: "Order not found." }, { status: 404 });
  if (Date.now() - new Date(order.createdAt).getTime() > FRESH_MS)
    return Response.json({ error: "Too late to email this order." }, { status: 410 });
  if (sent.has(order.id)) return Response.json({ ok: true, already: true });
  if (!emailReady()) {
    console.warn("[order-email] GMAIL_USER / GMAIL_APP_PASSWORD are not set — no email sent for", order.number);
    return Response.json({ error: "Email is not set up." }, { status: 503 });
  }
  try {
    sent.add(order.id);
    await sendOrderEmails(order);
    return Response.json({ ok: true });
  } catch (e) {
    sent.delete(order.id);
    console.error("[order-email]", e);
    return Response.json({ error: "Could not send the email." }, { status: 502 });
  }
}
