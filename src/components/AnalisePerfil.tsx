import { useState } from "react";
import { MessageSquarePlus, Sparkles, Wand2 } from "lucide-react";
import { ANALISE_SECCOES, RATINGS, type Rating } from "@/lib/analiseSchema";
import type { AnalysisItem } from "@/lib/types";
import { CampoTexto } from "./campos";

type Props = {
  itens: Record<string, AnalysisItem | undefined>;
  aoAvaliar: (itemKey: string, section: string, rating: Rating) => void;
  aoAnotar: (itemKey: string, section: string, notas: string) => void;
  aoPreAnalisar: () => void;
  aPreAnalisar: boolean;
  temInstagram: boolean;
};

export default function AnalisePerfil({
  itens,
  aoAvaliar,
  aoAnotar,
  aoPreAnalisar,
  aPreAnalisar,
  temInstagram,
}: Props) {
  const [notaAberta, setNotaAberta] = useState<Record<string, boolean>>({});

  const total = ANALISE_SECCOES.reduce((s, sec) => s + sec.itens.length, 0);
  const avaliados = Object.values(itens).filter((i) => i?.rating).length;

  return (
    <div className="space-y-5">
      <div className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-noite">
            {avaliados} de {total} pontos avaliados
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            Clica no estado de cada ponto. A nota é opcional.
          </p>
        </div>
        <button
          onClick={aoPreAnalisar}
          className="btn-dark shrink-0"
          disabled={aPreAnalisar || !temInstagram}
          title={
            temInstagram
              ? "A IA vê o perfil e preenche uma primeira avaliação"
              : "Preenche primeiro o Instagram do cliente"
          }
        >
          <Wand2 size={16} />
          {aPreAnalisar ? "A analisar o perfil…" : "Pré-analisar com IA"}
        </button>
      </div>

      {ANALISE_SECCOES.map((seccao) => (
        <div key={seccao.key} className="card overflow-hidden">
          <div className="border-b border-slate-100 bg-slate-50/60 px-6 py-4">
            <h3 className="font-extrabold text-noite">{seccao.titulo}</h3>
            <p className="mt-0.5 text-sm text-slate-500">{seccao.descricao}</p>
          </div>

          <div className="divide-y divide-slate-100">
            {seccao.itens.map((item) => {
              const guardado = itens[item.key];
              const temNota = !!guardado?.notes;
              const mostrarNota = notaAberta[item.key] || temNota;

              return (
                <div key={item.key} className="px-6 py-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-slate-800">
                          {item.label}
                        </p>
                        {guardado?.source === "ia" && (
                          <span
                            title="Sugerido pela IA. Confirma na reunião."
                            className="inline-flex items-center gap-1 rounded-full bg-lilas/50 px-2 py-0.5 text-[10px] font-bold uppercase text-roxo"
                          >
                            <Sparkles size={10} /> IA
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {item.dica}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      {RATINGS.map((r) => {
                        const ativo = guardado?.rating === r.value;
                        return (
                          <button
                            key={r.value}
                            type="button"
                            title={r.label}
                            onClick={() =>
                              aoAvaliar(item.key, seccao.key, r.value)
                            }
                            className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                              ativo
                                ? `${r.cor} text-white shadow-sm`
                                : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                            }`}
                          >
                            {r.short}
                          </button>
                        );
                      })}
                      {!mostrarNota && (
                        <button
                          type="button"
                          title="Acrescentar nota"
                          onClick={() =>
                            setNotaAberta((a) => ({ ...a, [item.key]: true }))
                          }
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-pink"
                        >
                          <MessageSquarePlus size={16} />
                        </button>
                      )}
                    </div>
                  </div>

                  {mostrarNota && (
                    <div className="mt-3">
                      <CampoTexto
                        valor={guardado?.notes ?? ""}
                        aoGravar={(v) => aoAnotar(item.key, seccao.key, v)}
                        placeholder="Nota para o plano…"
                        linhas={2}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
