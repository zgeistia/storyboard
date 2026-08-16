import { unlockGallery } from "@/actions/gallery";

export function PinForm({ token, wrong }: { token: string; wrong?: boolean }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-8">
      <p className="text-[11px] uppercase tracking-[0.32em] text-[#d4b483]">ZEEP</p>
      <h1 className="mt-3 font-[family-name:var(--font-serif)] text-4xl">Storyboard</h1>
      <p className="mt-3 text-sm text-[#9a9186]">Esse storyboard tem PIN. Pede para o estúdio se você não tiver.</p>
      <form action={unlockGallery} className="mt-8 flex flex-col gap-4">
        <input type="hidden" name="token" value={token} />
        <input
          name="pin"
          autoFocus
          placeholder="PIN"
          className="border border-[#f3eee6]/15 bg-[#141210] px-4 py-3 text-base outline-none focus:border-[#d4b483]"
        />
        {wrong ? <p className="text-sm text-red-300">PIN errado.</p> : null}
        <button type="submit" className="bg-[#d4b483] px-4 py-3 text-sm uppercase tracking-[0.18em] text-[#141210]">
          Entrar
        </button>
      </form>
    </main>
  );
}
