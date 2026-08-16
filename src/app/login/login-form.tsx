"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function LoginForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    setLoading(false);
    if (!res.ok) {
      setError("Senha errada.");
      return;
    }
    router.replace("/admin");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="mt-10 flex w-full max-w-sm flex-col gap-4">
      <label className="text-xs uppercase tracking-[0.22em] text-[#9a9186]">
        Senha do estúdio
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoFocus
          className="mt-2 w-full border border-[#f3eee6]/15 bg-[#141210] px-4 py-3 text-base text-[#f3eee6] outline-none focus:border-[#d4b483]"
        />
      </label>
      {error ? <p className="text-sm text-red-300">{error}</p> : null}
      <button
        type="submit"
        disabled={loading || !password}
        className="bg-[#d4b483] px-4 py-3 text-sm font-medium uppercase tracking-[0.18em] text-[#141210] disabled:opacity-40"
      >
        {loading ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
