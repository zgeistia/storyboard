import Link from "next/link";
import { LogoutButton } from "@/components/logout-button";

export const dynamic = "force-dynamic";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-[#f3eee6]/10 bg-[#0b0a09]/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <Link href="/admin" className="font-[family-name:var(--font-serif)] text-2xl tracking-tight">
            ZEEP
          </Link>
          <div className="flex items-center gap-6">
            <Link
              href="/admin/jobs/new"
              className="text-xs uppercase tracking-[0.18em] text-[#d4b483] hover:text-[#e8c56b]"
            >
              Novo storyboard
            </Link>
            <LogoutButton />
          </div>
        </div>
      </header>
      {children}
    </div>
  );
}
