import Link from "next/link";
import { notFound } from "next/navigation";
import { TakeSurvey } from "@/components/culture/TakeSurvey";
import { db, schema } from "@/db";
import { hasAnswered } from "@/lib/culture";
import { getViewer } from "@/lib/viewer";
import { eq } from "drizzle-orm";

export const metadata = { title: "Pulse survey" };

export default async function Survey({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const v = await getViewer();
  const s = await db.select().from(schema.surveys).where(eq(schema.surveys.id, Number(id))).get();
  if (!s) notFound();
  if (s.status !== "open" || (await hasAnswered(s.id, v.id))) {
    const closed = s.status !== "open";
    return (
      <div className="mx-auto grid max-w-md place-items-center py-16 text-center">
        <p className="text-7xl">{closed ? "🔒" : "💚"}</p>
        <h1 className="mt-4 font-display text-3xl font-semibold">{closed ? "This survey has closed" : "Thank you, your answers are in"}</h1>
        <p className="mt-2 text-muted">{closed ? "Look out for the next pulse next month." : "They're anonymous. HR sees results by department only once 3 or more people in it have answered."}</p>
        <Link href="/ess" className="mt-6 inline-flex min-h-12 items-center rounded-2xl bg-pine-800 px-6 font-semibold text-white">Back home</Link>
      </div>
    );
  }
  return <TakeSurvey id={s.id} title={s.title} questions={JSON.parse(s.questions)} />;
}
