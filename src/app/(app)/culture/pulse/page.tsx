import Link from "next/link";
import { Lock, MessageCircle } from "lucide-react";
import { PulseTrend } from "@/components/charts";
import { NewSurvey } from "@/components/culture/NewSurvey";
import { Bar, CountUp, Reveal } from "@/components/motion";
import { Badge, Card, CardHead } from "@/components/ui";
import { getNow } from "@/lib/automation";
import { getPulseTrend, getSurveyResults, getSurveys, MIN_GROUP, QUESTIONS } from "@/lib/culture";
import { fmtDay } from "@/lib/time";

export const metadata = { title: "Pulse surveys" };
const heat = (v: number) => (v >= 75 ? "bg-pine-700 text-white" : v >= 60 ? "bg-pine-300 text-pine-950" : v >= 45 ? "bg-saffron-200 text-pine-950" : "bg-red-100 text-red-800");

export default async function Pulse({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const { id } = await searchParams;
  const [now, all, trend] = await Promise.all([getNow(), getSurveys(), getPulseTrend()]);
  const current = all.find((s) => String(s.id) === id) ?? all.find((s) => s.status === "open") ?? all[0];
  const r = current ? await getSurveyResults(current.id) : null;
  if (!r) return <Card className="p-10 text-center text-muted">No surveys yet.</Card>;
  const rate = Math.round((r.responses / r.invited) * 100);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" aria-label="Survey">
          {all.map((s) => <Link key={s.id} href={`?id=${s.id}`} className={`min-h-10 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold ${s.id === current.id ? "border-pine-800 bg-pine-800 text-white" : "border-line bg-white"}`}>{s.title}{s.status === "open" ? " · open" : ""}</Link>)}
        </nav>
        <NewSurvey defaults={QUESTIONS.map((q) => q.text)} now={now} />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="!border-pine-800 !bg-pine-800 p-5 text-white"><p className="font-display text-5xl font-semibold tabular"><CountUp value={r.overall} />%</p><p className="mt-1 text-sm text-pine-100">favourable (answered 4 or 5)</p></Card>
        <Card className="p-5"><p className="font-display text-5xl font-semibold tabular"><CountUp value={rate} />%</p><p className="mt-1 text-sm text-muted">took part · {r.responses} of {r.invited}</p></Card>
        <Card className="p-5"><p className="font-display text-2xl font-semibold">{r.survey.status === "open" ? "Open" : "Closed"}</p><p className="mt-1 text-sm text-muted">{r.survey.status === "open" ? `Closes ${fmtDay(r.survey.closeAt)}` : `Closed ${fmtDay(r.survey.closeAt)}`}</p>{r.survey.status === "open" && <Badge tone="saffron" className="mt-2">Results update as people answer</Badge>}</Card>
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        <Reveal>
          <Card className="h-full">
            <CardHead title="Question by question" sub="Share of people who agree (4 or 5 out of 5)" />
            <div className="flex flex-col gap-4 p-5 sm:p-6">
              {r.questions.map((q, i) => (
                <div key={q.id}>
                  <div className="flex justify-between gap-3 text-sm"><span className="font-medium">{q.text}</span><span className="shrink-0 font-semibold tabular">{q.fav}%</span></div>
                  <div className="mt-2"><Bar pct={q.fav} delay={i * 0.1} className={q.fav >= 70 ? "bg-pine-700" : q.fav >= 55 ? "bg-pine-400" : "bg-saffron-400"} /></div>
                  <div className="mt-1.5 flex h-1.5 gap-0.5 overflow-hidden rounded-full" title="Spread of answers 1 to 5">
                    {q.dist.map((c, j) => <span key={j} style={{ flex: Math.max(c, 0.001) }} className={["bg-red-300", "bg-saffron-300", "bg-stone-300", "bg-pine-300", "bg-pine-600"][j]} />)}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </Reveal>
        <Reveal delay={0.08}>
          <Card className="h-full">
            <CardHead title="Getting better every month" sub="Favourable score and how many took part" />
            <div className="p-4 sm:p-6"><PulseTrend points={trend} /></div>
          </Card>
        </Reveal>
      </div>
      <Card>
        <CardHead title="By department" sub={`Favourable % per question. Hidden when fewer than ${MIN_GROUP} people answered, so nobody can be identified.`} />
        <div className="overflow-x-auto p-5 sm:p-6">
          <table className="w-full min-w-[640px] border-separate border-spacing-1 text-sm">
            <thead><tr><th className="text-left font-medium text-muted">Department</th>{r.questions.map((q, i) => <th key={q.id} title={q.text} className="px-1 text-center text-xs font-medium text-muted">Q{i + 1}</th>)}<th className="text-right text-xs font-medium text-muted">Answers</th></tr></thead>
            <tbody>
              {r.byDept.map((d) => (
                <tr key={d.id}>
                  <td className="py-1 pr-3 font-medium">{d.name}</td>
                  {d.hidden ? <td colSpan={r.questions.length} className="rounded-lg bg-paper py-2.5 text-center text-xs text-muted"><Lock size={12} className="mr-1 inline" />Fewer than {MIN_GROUP} answers</td>
                    : d.scores.map((v, i) => <td key={i} className={`rounded-lg py-2.5 text-center font-semibold tabular ${heat(v)}`}>{v}%</td>)}
                  <td className="text-right text-muted tabular">{d.n}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <ol className="mt-4 grid gap-1 text-xs text-muted sm:grid-cols-2">{r.questions.map((q, i) => <li key={q.id}>Q{i + 1}: {q.text}</li>)}</ol>
        </div>
      </Card>
      {r.comments.length > 0 && (
        <Card className="p-5 sm:p-6">
          <h2 className="font-display text-lg font-semibold">What people wrote <span className="font-sans text-sm font-normal text-muted">· anonymous</span></h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">{r.comments.slice(0, 8).map((c, i) => <p key={i} className="flex gap-2 rounded-xl bg-paper p-3 text-sm"><MessageCircle size={16} className="mt-0.5 shrink-0 text-pine-600" />{c}</p>)}</div>
        </Card>
      )}
    </div>
  );
}
