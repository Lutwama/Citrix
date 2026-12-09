import { NextResponse } from "next/server";
import { db, isDatabaseConfigured } from "@/lib/server/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Called once a day by a Vercel cron job (see vercel.json). Supabase pauses
// free projects after about a week without database activity, so this makes
// one tiny read to keep the enquiry database awake. It returns nothing private.
// If CRON_SECRET is set on Vercel, only Vercel's scheduler can call it.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  if (!isDatabaseConfigured) return NextResponse.json({ ok: false }, { status: 503 });
  try {
    await db.one("app_settings", { select: "id", id: "eq.1" });
    return NextResponse.json({ ok: true, at: new Date().toISOString() });
  } catch (e) {
    console.error("[keep-alive]", e);
    return NextResponse.json({ ok: false }, { status: 503 });
  }
}
