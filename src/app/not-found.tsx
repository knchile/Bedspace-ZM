import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="grid min-h-dvh place-items-center bg-surface px-4">
      <div className="max-w-md text-center">
        <Logo className="mx-auto" />
        <p className="mt-8 text-6xl font-extrabold text-brand-green">404</p>
        <h1 className="mt-2 text-xl font-bold">We couldn&apos;t find that page</h1>
        <p className="mt-2 text-sm text-muted-foreground">The listing may have been removed or the link is incorrect.</p>
        <div className="mt-6 flex justify-center gap-3"><Button asChild><Link href="/search">Search accommodation</Link></Button><Button asChild variant="outline"><Link href="/">Home</Link></Button></div>
      </div>
    </div>
  );
}
