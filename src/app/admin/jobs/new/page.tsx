import { createJob } from "@/actions/jobs";

export default function NewJobPage() {
  return (
    <main className="mx-auto max-w-xl px-6 py-10">
      <p className="text-[11px] uppercase tracking-[0.28em] text-[#d4b483]">Novo storyboard</p>
      <h1 className="mt-2 font-[family-name:var(--font-serif)] text-4xl">Montar storyboard</h1>
      <p className="mt-3 text-sm text-[#9a9186]">
        Sobe os contact sheets na sequência dos takes. Depois você libera o link para o cliente.
      </p>

      <form action={createJob} className="mt-8 flex flex-col gap-5">
        <label className="text-xs uppercase tracking-[0.18em] text-[#9a9186]">
          Cliente
          <input
            name="clientName"
            required
            className="mt-2 w-full border border-[#f3eee6]/15 bg-[#141210] px-4 py-3 text-base text-[#f3eee6] outline-none focus:border-[#d4b483]"
          />
        </label>
        <label className="text-xs uppercase tracking-[0.18em] text-[#9a9186]">
          Título do storyboard
          <input
            name="title"
            required
            placeholder="Campanha, ensaio, produto…"
            className="mt-2 w-full border border-[#f3eee6]/15 bg-[#141210] px-4 py-3 text-base text-[#f3eee6] outline-none focus:border-[#d4b483]"
          />
        </label>
        <label className="text-xs uppercase tracking-[0.18em] text-[#9a9186]">
          PIN opcional
          <input
            name="pin"
            className="mt-2 w-full border border-[#f3eee6]/15 bg-[#141210] px-4 py-3 text-base text-[#f3eee6] outline-none focus:border-[#d4b483]"
          />
        </label>
        <button
          type="submit"
          className="bg-[#d4b483] px-4 py-3 text-sm uppercase tracking-[0.18em] text-[#141210]"
        >
          Criar storyboard
        </button>
      </form>
    </main>
  );
}
