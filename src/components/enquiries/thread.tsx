import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { enquiryMessages, users } from "@/db/schema";
import { cn, timeAgo } from "@/lib/utils";
import { ReplyForm } from "./reply-form";
import { ActionButton } from "@/components/forms/action-button";
import { closeEnquiryAction } from "@/server/actions/enquiries";
import { Badge } from "@/components/ui/badge";

export async function EnquiryThread({ enquiry, meId, property }: { enquiry: { id: string; status: string; subject: string }; meId: string; property: { slug: string; title: string } }) {
  const msgs = await db
    .select({ id: enquiryMessages.id, body: enquiryMessages.body, createdAt: enquiryMessages.createdAt, senderId: enquiryMessages.senderId, senderName: users.name })
    .from(enquiryMessages)
    .innerJoin(users, eq(users.id, enquiryMessages.senderId))
    .where(eq(enquiryMessages.enquiryId, enquiry.id))
    .orderBy(asc(enquiryMessages.createdAt));
  const closeAction = closeEnquiryAction.bind(null, enquiry.id);
  return (
    <div className="rounded-2xl border bg-white shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b p-4">
        <div className="min-w-0">
          <Link href={`/property/${property.slug}`} className="block truncate font-semibold hover:underline">{property.title}</Link>
          <Badge variant={enquiry.status === "closed" ? "gray" : enquiry.status === "replied" ? "default" : "orange"} className="mt-1 capitalize">{enquiry.status}</Badge>
        </div>
        {enquiry.status !== "closed" && <ActionButton action={closeAction} variant="outline" size="sm" confirm="Close this conversation?">Close conversation</ActionButton>}
      </div>
      <div className="grid max-h-[60dvh] gap-3 overflow-y-auto p-4">
        {msgs.map((m) => (
          <div key={m.id} className={cn("flex", m.senderId === meId ? "justify-end" : "justify-start")}>
            <div className={cn("max-w-[85%] rounded-2xl px-4 py-2.5 text-sm", m.senderId === meId ? "rounded-br-md bg-brand-blue text-white" : "rounded-bl-md bg-surface")}>
              <p className="whitespace-pre-line">{m.body}</p>
              <p className={cn("mt-1 text-[11px]", m.senderId === meId ? "text-white/70" : "text-muted-foreground")}>{m.senderId === meId ? "You" : m.senderName} · {timeAgo(m.createdAt)}</p>
            </div>
          </div>
        ))}
      </div>
      {enquiry.status !== "closed" && <ReplyForm enquiryId={enquiry.id} />}
    </div>
  );
}
