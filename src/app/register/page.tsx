"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

function errMsg(e: unknown) {
  return e instanceof Error ? e.message : String(e);
}

export default function RegisterPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append("email", email);
      fd.append("password", password);
      fd.append("display_name", displayName); // server will ignore if not used

      const res = await fetch("/api/register", { method: "POST", body: fd });
      if (!res.ok) {
        const txt = await res.text().catch(() => "");
        throw new Error(txt || "Registration failed");
      }
      router.push("/lists");
    } catch (e: unknown) {
      setErr(errMsg(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-sky-200 flex items-center justify-center p-4 text-2xl text-black">
      <form
        onSubmit={onSubmit}
        className="w-full max-w-sm space-y-4 p-6 rounded-2xl bg-white border border-black/10 shadow"
      >
        <h1 className="text-2xl font-semibold text-center">Create your account</h1>
        {err && <p className="text-sm text-red-600">{err}</p>}

        <div className="space-y-1">
          <label className="text-sm">Display name</label>
          <input
          type="text"
            className="w-full rounded-xl border border-black/10 px-3 py-2"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            required
          />
        </div>

        <div className="space-y-1">
          <label className="text-sm">Email</label>
          <input
            type="email"
            className="w-full rounded-xl border border-black/10 px-3 py-2"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="space-y-1">
          <label className="text-sm">Password</label>
          <input
            type="password"
            className="w-full rounded-xl border border-black/10 px-3 py-2"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={3}
            required
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl bg-gray-700 text-white py-2 shadow disabled:opacity-60"
        >
          {loading ? "Creating..." : "Sign up"}
        </button>

        <p className="text-sm text-center">
          Already have an account?{" "}
          <a className="underline" href="/login">
            Log in
          </a>
        </p>
      </form>
    </div>
  );
}
