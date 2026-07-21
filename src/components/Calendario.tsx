import { useState } from "react";
import { Check, Plus, Sparkles, Trash2 } from "lucide-react";
import type { CalendarIdea, IdeaKind } from "@/lib/types";

const GRUPOS: {
  kind: IdeaKind;
  titulo: string;
  descricao: string;
  placeholder: string;
}[] = [
  {
    kind: "big_idea",
    titulo: "Big Idea do mês",
    descricao: "A ideia que puxa tudo o resto. Escolhe uma.",
    placeholder: "A grande ideia deste mês…",
  },
  {
    kind: "tema",
    titulo: "Temas complementares",
    descricao: "O que articula a Big Idea e é pertinente para o cliente.",
    placeholder: "Um tema a desenvolver…",
  },
  {
    kind: "duvida",
    titulo: "Dúvidas do público",
    descricao:
      "As perguntas que o público do cliente faz e o conteúdo vai responder.",
    placeholder: "Uma dúvida do público…",
  },
];

type Props = {
  ideias: CalendarIdea[];
  aoAdicionar: (kind: IdeaKind, titulo: string) => void;
  aoAlternar: (id: string, selected: boolean) => void;
  aoRemover: (id: string) => void;
  aoSugerir: () => void;
  aSugerir: boolean;
};

export default function Calendario({
  ideias,
  aoAdicionar,
  aoAlternar,
  aoRemover,
  aoSugerir,
  aSugerir,
}: Props) {
  const [novos, setNovos] = useState<Record<string, string>>({});
  const selecionadas = ideias.filter((i) => i.selected).length;

  return (
    <div className="space-y-5">
      <div className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-noite">
            {selecionadas}{" "}
            {selecionadas === 1 ? "ideia escolhida" : "ideias escolhidas"}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            Só as escolhidas entram no plano de trabalho.
          </p>
        </div>
        <button
          onClick={aoSugerir}
          className="btn-dark shrink-0"
          disabled={aSugerir}
        >
          <Sparkles size={16} />
          {aSugerir ? "A pensar…" : "Sugerir com IA"}
        </button>
      </div>

      {GRUPOS.map((grupo) => {
        const doGrupo = ideias
          .filter((i) => i.kind === grupo.kind)
          .sort((a, b) => a.position - b.position);

        return (
          <div key={grupo.kind} className="card overflow-hidden">
            <div className="border-b border-slate-100 bg-slate-50/60 px-6 py-4">
              <h3 className="font-extrabold text-noite">{grupo.titulo}</h3>
              <p className="mt-0.5 text-sm text-slate-500">{grupo.descricao}</p>
            </div>

            <div className="divide-y divide-slate-100">
              {doGrupo.map((ideia) => (
                <div
                  key={ideia.id}
                  className="flex items-start gap-3 px-6 py-3.5 transition hover:bg-slate-50/60"
                >
                  <button
                    onClick={() => aoAlternar(ideia.id, !ideia.selected)}
                    className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-md border-2 transition ${
                      ideia.selected
                        ? "border-pink bg-pink text-white"
                        : "border-slate-300 text-transparent hover:border-pink"
                    }`}
                    title={ideia.selected ? "Tirar do plano" : "Pôr no plano"}
                  >
                    <Check size={14} strokeWidth={3} />
                  </button>

                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-sm ${
                        ideia.selected
                          ? "font-semibold text-noite"
                          : "text-slate-600"
                      }`}
                    >
                      {ideia.title}
                    </p>
                    {ideia.description && (
                      <p className="mt-0.5 text-xs text-slate-500">
                        {ideia.description}
                      </p>
                    )}
                  </div>

                  {ideia.source === "ia" && (
                    <span className="shrink-0 rounded-full bg-lilas/50 px-2 py-0.5 text-[10px] font-bold uppercase text-roxo">
                      IA
                    </span>
                  )}

                  <button
                    onClick={() => aoRemover(ideia.id)}
                    className="shrink-0 rounded-lg p-1.5 text-slate-300 transition hover:bg-rose-50 hover:text-rose-600"
                    title="Apagar"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}

              <form
                className="flex gap-2 px-6 py-3.5"
                onSubmit={(e) => {
                  e.preventDefault();
                  const v = (novos[grupo.kind] ?? "").trim();
                  if (!v) return;
                  aoAdicionar(grupo.kind, v);
                  setNovos((n) => ({ ...n, [grupo.kind]: "" }));
                }}
              >
                <input
                  className="input"
                  placeholder={grupo.placeholder}
                  value={novos[grupo.kind] ?? ""}
                  onChange={(e) =>
                    setNovos((n) => ({ ...n, [grupo.kind]: e.target.value }))
                  }
                />
                <button type="submit" className="btn-ghost shrink-0">
                  <Plus size={16} />
                </button>
              </form>
            </div>
          </div>
        );
      })}
    </div>
  );
}
