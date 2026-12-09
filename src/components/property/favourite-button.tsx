"use client";
import { useOptimistic, useTransition } from "react";
import { Heart } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { toggleFavourite } from "@/server/actions/favourites";
import { cn } from "@/lib/utils";

export function FavouriteButton({ propertyId, initial, variant = "overlay" }: { propertyId: string; initial: boolean; variant?: "overlay" | "button" }) {
  const [pending, start] = useTransition();
  const [fav, setFav] = useOptimistic(initial);
  const router = useRouter();
  const onClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    start(async () => {
      setFav(!fav);
      const res = await toggleFavourite(propertyId);
      if (res.requiresLogin) {
        toast.info("Sign in as a student to save properties.");
        router.push(`/login?callbackUrl=${encodeURIComponent(window.location.pathname)}`);
        return;
      }
      if (!res.ok) toast.error(res.message ?? "Could not update favourites");
      else toast.success(res.favourited ? "Saved to favourites" : "Removed from favourites");
      router.refresh();
    });
  };
  if (variant === "button")
    return (
      <button onClick={onClick} disabled={pending} className="inline-flex h-10 items-center gap-2 rounded-xl border bg-white px-4 text-sm font-semibold hover:bg-surface" aria-pressed={fav}>
        <Heart className={cn("size-4", fav && "fill-red-500 text-red-500")} /> {fav ? "Saved" : "Save"}
      </button>
    );
  return (
    <button
      onClick={onClick}
      disabled={pending}
      aria-label={fav ? "Remove from favourites" : "Save to favourites"}
      aria-pressed={fav}
      className="relative z-10 flex size-9 items-center justify-center rounded-full bg-white/95 shadow transition-transform hover:scale-110"
    >
      <Heart className={cn("size-[18px]", fav ? "fill-red-500 text-red-500" : "text-foreground")} />
    </button>
  );
}
