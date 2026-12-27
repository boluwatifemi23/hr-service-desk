import Link from "next/link";
import { ShoutoutCard } from "@/components/culture/ShoutoutCard";
import { Card } from "@/components/ui";
import { getNow } from "@/lib/automation";
import { getShoutouts, VALUES } from "@/lib/culture";
import { fmtWhen } from "@/lib/time";

export const metadata = { title: "Shout-outs" };

export default async function Shoutouts({ searchParams }: { searchParams: Promise<{ v?: string }> }) {
  const { v } = await searchParams;
  const [now, all] = await Promise.all([getNow(), getShoutouts()]);
  const featured = all.find((s) => s.featured);
  const list = all.filter((s) => !s.featured && (!v || s.value === v));
  const top = Object.entries(all.reduce<Record<string, number>>((m, s) => ({ ...m, [s.to]: (m[s.to] ?? 0) + 1 }), {})).sort((a, b) => b[1] - a[1]).slice(0, 5);
  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_300px]">
      <div className="flex flex-col gap-5">
        {featured && <ShoutoutCard s={featured} when={fmtWhen(featured.at, now)} big />}
        <nav className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" aria-label="Value">
          <Link href="?" className={`min-h-10 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold ${!v ? "border-pine-800 bg-pine-800 text-white" : "border-line bg-white"}`}>All values</Link>
          {VALUES.map((x) => <Link key={x} href={`?v=${encodeURIComponent(x)}`} className={`min-h-10 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold ${v === x ? "border-pine-800 bg-pine-800 text-white" : "border-line bg-white"}`}>{x}</Link>)}
        </nav>
        <div className="columns-1 gap-4 sm:columns-2">
          {list.map((s) => <ShoutoutCard key={s.id} s={s} when={fmtWhen(s.at, now)} canFeature />)}
        </div>
      </div>
      <div className="flex flex-col gap-4">
        <Card className="p-5">
          <h2 className="font-display text-lg font-semibold">Most appreciated</h2>
          <ol className="mt-3 flex flex-col gap-2">{top.map(([name, c], i) => <li key={name} className="flex items-center gap-3 text-sm"><span className="grid h-7 w-7 place-items-center rounded-full bg-saffron-100 font-bold text-saffron-700">{i + 1}</span><span className="flex-1 font-medium">{name}</span><span className="text-muted">{c}</span></li>)}</ol>
        </Card>
        <Card className="p-5 text-sm text-muted">Staff give shout-outs from the People portal. Each one is posted in Teams #shout-outs and the person gets a note. Pick one a week to feature on everyone's home screen.</Card>
      </div>
    </div>
  );
}
