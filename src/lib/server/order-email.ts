import nodemailer from "nodemailer";
import { brand } from "@/lib/brand";
import { formatPrice } from "@/lib/catalog";
import type { Order } from "@/lib/store";

// Order emails are sent from the shop mailbox (info@rozedeco.com, hosted by Hostinger).
// Needs, in .env.local and on the host (Hostinger / Vercel environment variables):
//   SMTP_PASS           the password of the info@rozedeco.com mailbox
// Optional:
//   SMTP_USER           the mailbox that sends (default info@rozedeco.com)
//   SMTP_HOST           default smtp.hostinger.com
//   SMTP_PORT           default 465 (SSL)
//   ORDER_EMAIL_TO      who receives new orders (default: the sending mailbox)
//   SITE_URL            the live site address, for the "view your order" link

export const SITE_URL = (process.env.SITE_URL || "https://rose-deco.vercel.app").replace(/\/$/, "");

const SMTP_USER = () => process.env.SMTP_USER || "info@rozedeco.com";
export const emailReady = () => !!process.env.SMTP_PASS;

const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** The email body: customer details and what they ordered. */
function orderHtml(order: Order, forCustomer: boolean) {
  const c = order.customer;
  const link = `${SITE_URL}/order/${order.id}`;
  const rows = order.items
    .map(
      (i) => `
      <tr>
        <td style="padding:10px 0;border-bottom:1px solid #e3e3e3">
          <strong>${esc(i.name)}</strong><br>
          <span style="color:#555">${esc(i.colorName)}${i.sizeLabel ? ` · ${esc(i.sizeLabel)}` : ""} · Qty ${esc(i.qty)}</span>
          ${i.readyNow ? "" : `<br><span style="color:#b8873a">Out of stock — ready in about 2 weeks</span>`}
        </td>
        <td style="padding:10px 0;border-bottom:1px solid #e3e3e3;text-align:right;white-space:nowrap">${esc(formatPrice(i.price * i.qty))}</td>
      </tr>`,
    )
    .join("");
  const detail = (label: string, value: string) =>
    value ? `<tr><td style="padding:4px 12px 4px 0;color:#555;white-space:nowrap">${label}</td><td style="padding:4px 0">${esc(value)}</td></tr>` : "";

  return `<!doctype html>
<html><body style="margin:0;background:#f5f5f5;font-family:Arial,Helvetica,sans-serif;color:#000">
  <div style="max-width:560px;margin:0 auto;background:#fff;padding:28px">
    <p style="margin:0;font-size:12px;letter-spacing:3px;text-transform:uppercase;color:#555">${esc(brand.name)}</p>
    <h1 style="font-family:Georgia,serif;font-weight:normal;font-size:28px;margin:12px 0 4px">
      ${forCustomer ? `Thank you, ${esc(c.name.split(" ")[0])}!` : "New order"}
    </h1>
    <p style="margin:0 0 20px;color:#555">
      Order <strong>${esc(order.number)}</strong> · ${esc(new Date(order.createdAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Beirut" }))}
    </p>
    ${forCustomer ? `<p style="font-size:16px;line-height:1.5">We received your order and will call you on <strong>${esc(c.phone)}</strong> to confirm the delivery. You pay in cash when it arrives.</p>` : ""}

    <h2 style="font-size:14px;letter-spacing:2px;text-transform:uppercase;margin:24px 0 8px">Order</h2>
    <table style="width:100%;border-collapse:collapse;font-size:15px">${rows}
      ${
        order.delivery
          ? `<tr>
        <td style="padding:10px 0 0;color:#555">Delivery</td>
        <td style="padding:10px 0 0;text-align:right;color:#555">${esc(formatPrice(order.delivery))}</td>
      </tr>`
          : ""
      }
      <tr>
        <td style="padding:12px 0;font-weight:bold">Total</td>
        <td style="padding:12px 0;text-align:right;font-weight:bold">${esc(formatPrice(order.total))}</td>
      </tr>
    </table>
    <p style="margin:0;color:#555;font-size:13px">${esc(order.payment)}</p>

    <h2 style="font-size:14px;letter-spacing:2px;text-transform:uppercase;margin:24px 0 8px">${forCustomer ? "Delivery details" : "Customer"}</h2>
    <table style="border-collapse:collapse;font-size:15px">
      ${detail("Name", c.name)}${detail("Phone", c.phone)}${detail("Email", c.email)}${detail("City / area", c.city)}${detail("Address", c.address)}${detail("Notes", c.notes)}
    </table>

    <p style="margin:28px 0 0">
      <a href="${forCustomer ? link : `${SITE_URL}/admin/orders`}" style="display:inline-block;background:#000;color:#fff;text-decoration:none;padding:14px 24px;font-size:14px;letter-spacing:2px;text-transform:uppercase">
        ${forCustomer ? "See your order status" : "Open in admin"}
      </a>
    </p>
    ${forCustomer ? `<p style="margin:24px 0 0;color:#555;font-size:13px">Questions? Call ${esc(brand.phone)} or reply to this email.</p>` : ""}
  </div>
</body></html>`;
}

/** Sends the new order to the shop, and a copy to the customer if they gave an email. */
export async function sendOrderEmails(order: Order) {
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.hostinger.com",
    port: Number(process.env.SMTP_PORT || 465),
    secure: Number(process.env.SMTP_PORT || 465) === 465,
    auth: { user: SMTP_USER(), pass: process.env.SMTP_PASS },
  });
  const from = `"${brand.name}" <${SMTP_USER()}>`;
  const shop = process.env.ORDER_EMAIL_TO || SMTP_USER();
  const sends = [
    transport.sendMail({
      from,
      to: shop,
      replyTo: order.customer.email || undefined,
      subject: `New order ${order.number} — ${order.customer.name} · ${formatPrice(order.total)}`,
      html: orderHtml(order, false),
    }),
  ];
  const customer = order.customer.email?.trim();
  if (customer && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer)) {
    sends.push(
      transport.sendMail({
        from,
        to: customer,
        replyTo: shop,
        subject: `Your ${brand.name} order ${order.number}`,
        html: orderHtml(order, true),
      }),
    );
  }
  await Promise.all(sends);
}
