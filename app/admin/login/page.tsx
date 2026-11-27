"use client";
import { useState } from "react";

export default function Login() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password }) });
    if (res.ok) location.href = "/admin/orders";
    else {
      setError((await res.json()).error || "حصلت مشكلة");
      setBusy(false);
    }
  }
  return (
    <main className="grid min-h-dvh place-items-center px-4">
      <form onSubmit={submit} className="card w-full max-w-sm space-y-4 p-6">
        <div className="text-center">
          <div className="mx-auto mb-3 grid size-14 place-items-center rounded-2xl bg-brand-500 text-2xl">🔒</div>
          <h1 className="text-xl font-black">لوحة الأدمن</h1>
        </div>
        <input type="password" className="input" placeholder="الباسورد" value={password} onChange={(e) => setPassword(e.target.value)} autoFocus />
        {error && <div className="rounded-xl bg-rose-50 px-3 py-2 text-sm font-bold text-rose-700">{error}</div>}
        <button className="btn-primary w-full" disabled={busy || !password}>دخول</button>
      </form>
    </main>
  );
}
