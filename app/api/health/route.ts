import { q } from "@/lib/db";

export const dynamic = "force-dynamic";

// Public diagnostic: shows whether the database connection works (never prints secrets).
export async function GET() {
  const env = {
    DATABASE_URL: !!process.env.DATABASE_URL,
    ADMIN_PASSWORD: !!process.env.ADMIN_PASSWORD,
    SESSION_SECRET: !!process.env.SESSION_SECRET,
  };
  try {
    const rows = await q<{ n: number }>(`SELECT count(*)::int AS n FROM categories`);
    return Response.json({ ok: true, database: "connected", categories: rows[0]?.n, env });
  } catch (e: any) {
    let message = String(e?.message || e);
    const url = process.env.DATABASE_URL;
    if (url) message = message.split(url).join("[DATABASE_URL]");
    message = message.replace(/postgres(ql)?:\/\/[^\s]+/g, "[DATABASE_URL]");
    return Response.json({ ok: false, error: message, code: e?.code, env }, { status: 500 });
  }
}
