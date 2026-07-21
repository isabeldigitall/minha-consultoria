import { useState } from "react";
import { Plus, Trash2, Wand2 } from "lucide-react";
import type { Competitor } from "@/lib/types";
import { CampoTexto } from "./campos";

type Props = {
  concorrentes: Competitor[];
  aoAdicionar: (handle: string) => void;
  aoAtualizar: (id: string, campos: Partial<Competitor>) => void;
  aoRemover: (id: string) => void;
  aoAnalisar: (id: string) => void;
  aAnalisar: string | null;
};

export default function Concorrentes({
  concorrentes,
  aoAdicionar,
  aoAtualizar,
  aoRemover,
  aoAnalisar,
  aAnalisar,
}: Props) {
  const [novo, setNovo] = useState("");

  function adicionar(e: React.FormEvent) {
    e.preventDefault();
    const h = novo.trim().replace(/^@/, "");
    if (!h) return;
    aoAdicionar(h);
    setNovo("");
  }

  return (
    <div className="space-y-4">
      <form onSubmit={adicionar} className="flex gap-2">
        <input
          className="input"
          placeholder="Instagram do concorrente, sem o @"
          value={novo}
          onChange={(e) => setNovo(e.target.value)}
        />
        <button type="submit" className="btn-primary shrink-0">
          <Plus size={16} />
          Juntar
        </button>
      </form>

      {concorrentes.length === 0 ? (
        <p className="rounded-xl bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
          Junta um ou dois concorrentes que o cliente admire ou tema.
        </p>
      ) : (
        concorrentes.map((c) => (
          <div key={c.id} className="card p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-bold text-noite">@{c.handle}</p>
                {c.data && typeof c.data.followers === "number" && (
                  <p className="text-xs text-slate-500">
                    {(c.data.followers as number).toLocaleString("pt-PT")}{" "}
                    seguidores
                  </p>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  onClick={() => aoAnalisar(c.id)}
                  className="btn-ghost !px-3 !py-2"
                  disabled={aAnalisar === c.id}
                  title="A IA vê o perfil e resume o que ele anda a fazer"
                >
                  <Wand2 size={14} />
                  {aAnalisar === c.id ? "A ver…" : "Analisar"}
                </button>
                <button
                  onClick={() => aoRemover(c.id)}
                  className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                  title="Remover"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <CampoTexto
                label="Conteúdo"
                valor={c.content_notes}
                aoGravar={(v) => aoAtualizar(c.id, { content_notes: v })}
                placeholder="O que publica, com que frequência, o que resulta…"
                linhas={4}
              />
              <CampoTexto
                label="Stories"
                valor={c.stories_notes}
                aoGravar={(v) => aoAtualizar(c.id, { stories_notes: v })}
                placeholder="Como usa os stories, bastidores, vendas…"
                linhas={4}
              />
            </div>
          </div>
        ))
      )}
    </div>
  );
}
