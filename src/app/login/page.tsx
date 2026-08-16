import { redirect } from "next/navigation";
import { isLoggedIn } from "@/lib/auth";
import { LoginForm } from "./login-form";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  if (await isLoggedIn()) redirect("/admin");

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-8 py-16">
      <p className="text-xs uppercase tracking-[0.35em] text-[#d4b483]">Estúdio</p>
      <h1 className="mt-4 font-[family-name:var(--font-serif)] text-6xl tracking-tight">ZEEP</h1>
      <p className="mt-4 max-w-md text-[#9a9186]">
        Monta o storyboard com os contact sheets e libera para o cliente. Ele vê os takes em
        sequência, escolhe uma das quatro imagens, ou comenta.
      </p>
      <LoginForm />
    </main>
  );
}
