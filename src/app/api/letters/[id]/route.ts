import { eq } from "drizzle-orm";
import { PDFDocument, StandardFonts, degrees, rgb } from "pdf-lib";
import { db, schema } from "@/db";
import { getViewer } from "@/lib/viewer";
import { isHR } from "@/lib/personas";
import { fmtDay } from "@/lib/time";
import { getSetting } from "@/lib/settings";

const PINE = rgb(0.043, 0.22, 0.196);
const SAFFRON = rgb(0.969, 0.682, 0.165);
const INK = rgb(0.075, 0.129, 0.122);
const MUTED = rgb(0.357, 0.404, 0.396);
const SALARY: Record<string, number> = { staff: 420000, manager: 850000, hr_admin: 650000, head_hr: 1200000 };
const naira = (n: number) => "NGN " + n.toLocaleString("en-NG") + ".00";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const viewer = await getViewer();
  const r = await db.select().from(schema.requests).where(eq(schema.requests.id, id)).get();
  if (!r || !r.type.toLowerCase().includes("letter")) return new Response("Not found", { status: 404 });
  if (r.requesterId !== viewer.id && !isHR(viewer.role)) return new Response("Not allowed", { status: 403 });
  const e = await db.select().from(schema.employees).where(eq(schema.employees.id, r.requesterId)).get();
  if (!e) return new Response("Not found", { status: 404 });
  const now = (await db.select().from(schema.settings).where(eq(schema.settings.key, "now")).get())?.value ?? "2027-01-07T09:00";
  const d = JSON.parse(r.details || "{}") as Record<string, string>;
  const final = r.stage === "done";
  const sign = await getSetting("signatory");

  const pdf = await PDFDocument.create();
  pdf.setTitle(`${r.type} ${r.id}`);
  pdf.setAuthor("Northwind Group HR");
  const page = pdf.addPage([595.28, 841.89]);
  const reg = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const { width, height } = page.getSize();
  const M = 64;

  // Letterhead
  page.drawRectangle({ x: 0, y: height - 96, width, height: 96, color: PINE });
  page.drawRectangle({ x: 0, y: height - 100, width, height: 4, color: SAFFRON });
  page.drawRectangle({ x: M, y: height - 66, width: 34, height: 34, color: SAFFRON });
  page.drawText("N", { x: M + 10, y: height - 58, size: 20, font: bold, color: PINE });
  page.drawText("NORTHWIND GROUP", { x: M + 48, y: height - 50, size: 15, font: bold, color: rgb(1, 1, 1) });
  page.drawText("People & HR  ·  14 Admiralty Way, Lekki Phase 1, Lagos  ·  hr@northwind.ng", { x: M + 48, y: height - 66, size: 8.5, font: reg, color: rgb(0.85, 0.92, 0.9) });

  let y = height - 150;
  const line = (t: string, o: { size?: number; font?: typeof reg; color?: typeof INK; gap?: number } = {}) => {
    page.drawText(t, { x: M, y, size: o.size ?? 10.5, font: o.font ?? reg, color: o.color ?? INK });
    y -= o.gap ?? 16;
  };
  const para = (t: string) => {
    const words = t.split(" ");
    let cur = "";
    for (const w of words) {
      const test = cur ? cur + " " + w : w;
      if (reg.widthOfTextAtSize(test, 10.5) > width - M * 2) { line(cur); cur = w; } else cur = test;
    }
    if (cur) line(cur);
    y -= 8;
  };

  line(`Ref: NW/HR/${r.id}`, { color: MUTED, size: 9 });
  line(`${fmtDay(final ? r.resolvedAt ?? now : now)} ${(r.resolvedAt ?? now).slice(0, 4)}`, { color: MUTED, size: 9, gap: 28 });
  const to = d["Addressed to"] ?? d.Embassy ?? "To whom it may concern";
  line(to, { font: bold, gap: 26 });
  const subject = r.type === "Bank letter" ? `CONFIRMATION OF EMPLOYMENT AND SALARY: ${e.name.toUpperCase()}` : r.type === "Embassy letter" ? `LETTER OF INTRODUCTION FOR VISA APPLICATION: ${e.name.toUpperCase()}` : `CONFIRMATION OF EMPLOYMENT: ${e.name.toUpperCase()}`;
  line(subject, { font: bold, size: 10.5, gap: 24 });
  const since = `${fmtDay(e.startDate + "T09:00").slice(4)} ${e.startDate.slice(0, 4)}`;
  para(`This is to confirm that ${e.name} has been employed by Northwind Group since ${since} and currently holds the position of ${e.title} on a permanent, full-time contract.`);
  if (r.type === "Bank letter") {
    if ((d["Include salary"] ?? "").startsWith("Yes")) para(`${e.name.split(" ")[0]}'s ${d["Include salary"]?.includes("net") ? "net" : "gross"} monthly salary is ${naira(SALARY[e.role] ?? 420000)}, paid on the 25th of each month into the account on our payroll records.`);
    para(`This letter is issued at the employee's request in support of a ${(d.Purpose ?? "banking").toLowerCase()} application${d["Needed by"] ? `, needed by ${d["Needed by"]}` : ""}. Northwind Group will not be liable for any obligation undertaken by the employee.`);
  } else if (r.type === "Embassy letter") {
    para(`${e.name.split(" ")[0]} intends to travel for ${(d.Purpose ?? "a holiday").toLowerCase()} during ${d["Travel dates"] ?? "the dates stated in the application"}. This leave has been noted by the company, and ${e.name.split(" ")[0]} is expected to resume duties immediately afterwards.`);
    para("We kindly request that you give the application your favourable consideration. Please contact us if you need any further information.");
  } else {
    para(`This letter is issued at the employee's request for ${(d.Purpose ?? "official purposes").toLowerCase()}.`);
  }
  para("For any verification, please contact the People & HR team at hr@northwind.ng or +234 1 000 0000, quoting the reference above.");
  y -= 6;
  line("Yours faithfully,", { gap: 44 });
  page.drawLine({ start: { x: M, y: y + 16 }, end: { x: M + 160, y: y + 16 }, thickness: 0.8, color: MUTED });
  line(sign.name, { font: bold, gap: 14 });
  line(`${sign.title}, for Northwind Group`, { color: MUTED, size: 9.5 });

  // Footer
  page.drawLine({ start: { x: M, y: 70 }, end: { x: width - M, y: 70 }, thickness: 0.5, color: rgb(0.9, 0.89, 0.85) });
  page.drawText(`Verify this letter at hr.northwind.ng/verify/${r.id}`, { x: M, y: 54, size: 8, font: reg, color: MUTED });
  page.drawText("Demo document. Northwind Group is a fictional company.", { x: M, y: 42, size: 8, font: reg, color: MUTED });
  if (!final) page.drawText("DRAFT", { x: 150, y: 380, size: 120, font: bold, color: SAFFRON, opacity: 0.18, rotate: degrees(35) });

  const bytes = await pdf.save();
  return new Response(Buffer.from(bytes), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${r.id}-${r.type.replace(/\W+/g, "-")}.pdf"` },
  });
}
