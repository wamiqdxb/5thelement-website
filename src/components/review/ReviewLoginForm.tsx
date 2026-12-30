"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function ReviewLoginForm({ redirectTo }: { redirectTo: string }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/review/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setError(data.error ?? "Something went wrong.");
        setBusy(false);
        return;
      }
      router.replace(redirectTo);
      router.refresh();
    } catch {
      setError("Couldn't reach the server. Try again.");
      setBusy(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="mt-8 flex flex-col gap-3">
      <input
        type="password"
        autoFocus
        required
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="Team password"
        className="rounded-lg border border-white/20 bg-white/5 px-4 py-3 font-sans text-[15px] text-white outline-none placeholder:text-white/35 focus:border-blue-lit"
      />
      {error && <p className="text-[13.5px] text-copper">{error}</p>}
      <button
        type="submit"
        disabled={busy || !password}
        className="rounded-full bg-white px-6 py-3.5 font-sans text-[13.5px] font-semibold text-navy transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {busy ? "Checking…" : "Enter"}
      </button>
    </form>
  );
}
