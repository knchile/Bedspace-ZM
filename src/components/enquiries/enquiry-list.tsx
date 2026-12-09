import Link from "next/link";
import { MessageSquareText } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { Badge } from "@/components/ui/badge";
import { timeAgo } from "@/lib/utils";

export type EnquiryRow = { id: string; subject: string; status: string; lastMessageAt: Date; otherName: string; preview: string | null };

export function EnquiryList({ rows, base, emptyText }: { rows: EnquiryRow[]; base: string; emptyText: string }) {
  if (!rows.length) return <EmptyState icon={MessageSquareText} title="No enquiries yet" description={emptyText} />;
  return (
    <ul className="divide-y overflow-hidden rounded-2xl border bg-white shadow-card">
      {rows.map((e) => (
        <li key={e.id}>
          <Link href={`${base}/${e.id}`} className="flex items-start gap-3 p-4 hover:bg-surface/60">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-blue-50 text-brand-blue"><MessageSquareText className="size-5" /></div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate font-semibold">{e.subject}</p>
                <span className="shrink-0 text-xs text-muted-foreground">{timeAgo(e.lastMessageAt)}</span>
              </div>
              <p className="text-xs text-muted-foreground">{e.otherName}</p>
              <p className="mt-1 line-clamp-1 text-sm text-foreground/80">{e.preview}</p>
            </div>
            <Badge variant={e.status === "open" ? "orange" : e.status === "replied" ? "default" : "gray"} className="capitalize">{e.status}</Badge>
          </Link>
        </li>
      ))}
    </ul>
  );
}
