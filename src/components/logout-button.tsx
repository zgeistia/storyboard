"use client";

import { useRouter } from "next/navigation";

export function LogoutButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={async () => {
        await fetch("/api/auth/logout", { method: "POST" });
        router.replace("/login");
        router.refresh();
      }}
      className="text-xs uppercase tracking-[0.18em] text-[#9a9186] hover:text-[#f3eee6]"
    >
      Sair
    </button>
  );
}
