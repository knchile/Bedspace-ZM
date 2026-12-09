"use client";
import { useRouter, useSearchParams } from "next/navigation";

export function SortSelect({ value }: { value: string }) {
  const router = useRouter();
  const params = useSearchParams();
  return (
    <select
      aria-label="Sort results"
      value={value}
      onChange={(e) => {
        const q = new URLSearchParams(params.toString());
        q.set("sort", e.target.value);
        q.delete("page");
        router.push(`/search?${q}`);
      }}
      className="h-10 rounded-xl border bg-white px-3 text-sm font-medium"
    >
      <option value="newest">Newest first</option>
      <option value="price_asc">Lowest price</option>
      <option value="price_desc">Highest price</option>
      <option value="distance">Closest to institution</option>
    </select>
  );
}
