import { PageHeader } from "@/components/admin/AdminShell";
import { Inbox } from "@/components/admin/Inbox";

// Admin pages render only after login (AdminShell), so skip Next.js's instant-navigation dev check.
export const instant = false;

export const metadata = { title: "Messages" };

export default function MessagesPage() {
  return (
    <>
      <PageHeader title="Messages" subtitle="Enquiries submitted through the contact form" />
      <Inbox />
    </>
  );
}
