/** Simple, readable long-form layout for informational pages. */
export function ContentPage({ title, intro, updated, children }: { title: string; intro?: string; updated?: string; children: React.ReactNode }) {
  return (
    <div className="bg-surface/60">
      <section className="border-b bg-white">
        <div className="container-page max-w-4xl py-10 sm:py-14">
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{title}</h1>
          {intro && <p className="mt-3 text-lg text-muted-foreground">{intro}</p>}
          {updated && <p className="mt-2 text-xs text-muted-foreground">Last updated: {updated}</p>}
        </div>
      </section>
      <div className="container-page max-w-4xl py-10">
        <div className="prose-page">{children}</div>
      </div>
    </div>
  );
}
