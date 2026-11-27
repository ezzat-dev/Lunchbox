import { NextResponse } from "next/server";
import { ADMIN_COOKIE, adminPassword, createToken } from "@/lib/auth";

export async function POST(req: Request) {
  const { password } = await req.json().catch(() => ({}));
  if (typeof password !== "string" || password !== adminPassword()) {
    await new Promise((r) => setTimeout(r, 600));
    return NextResponse.json({ error: "الباسورد غلط" }, { status: 401 });
  }
  const { token, maxAge } = await createToken();
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  });
  return res;
}
