/* Nightly reset for the public demo, called by Vercel Cron (see vercel.json).
   Puts the data and the demo clock back to Thursday 7 January 2027 so every visitor gets a clean start. */
import { seedDemo } from "@/lib/seed";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Unauthorized", { status: 401 });
  const t = Date.now();
  const r = await seedDemo();
  return Response.json({ ok: true, seconds: (Date.now() - t) / 1000, ...r });
}
