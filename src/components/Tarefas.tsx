import {
  Check,
  CircleCheck,
  Clock,
  Eye,
  Plus,
  Trash2,
  User,
} from "lucide-react";
import { useState } from "react";
import type { Task } from "@/lib/types";

type Props = {
  tarefas: Task[];
  aoAlternarFeita: (id: string, done: boolean) => void;
  aoMarcarRevista: (id: string) => void;
  aoAdicionar: (fase: string, titulo: string) => void;
  aoRemover: (id: string) => void;
};

export default function Tarefas({
  tarefas,
  aoAlternarFeita,
  aoMarcarRevista,
  aoAdicionar,
  aoRemover,
}: Props) {
  const [novos, setNovos] = useState<Record<string, string>>({});

  const fases = [...new Set(tarefas.map((t) => t.phase))];
  const feitas = tarefas.filter((t) => t.done).length;
  const porRever = tarefas.filter(
    (t) => t.done && !t.reviewed && t.owner === "cliente",
  );

  if (tarefas.length === 0) {
    return (
      <p className="rounded-xl bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
        As tarefas aparecem aqui assim que gerares o plano.
      </p>
    );
  }

  return (
    <div className="space-y-5">
      <div className="card p-5">
        <div className="mb-2 flex items-center justify-between text-sm">
          <span className="font-semibold text-noite">
            {feitas} de {tarefas.length} feitas
          </span>
          <span className="text-slate-500">
            {Math.round((feitas / tarefas.length) * 100)}%
          </span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-pink transition-all"
            style={{ width: `${(feitas / tarefas.length) * 100}%` }}
          />
        </div>

        {porRever.length > 0 && (
          <p className="mt-4 rounded-xl bg-dourado/20 px-3.5 py-2.5 text-sm text-noite">
            <strong>{porRever.length}</strong>{" "}
            {porRever.length === 1
              ? "tarefa marcada como feita pela cliente e ainda por rever."
              : "tarefas marcadas como feitas pela cliente e ainda por rever."}
          </p>
        )}
      </div>

      {fases.map((fase) => {
        const daFase = tarefas
          .filter((t) => t.phase === fase)
          .sort((a, b) => a.position - b.position);

        return (
          <div key={fase} className="card overflow-hidden">
            <div className="border-b border-slate-100 bg-slate-50/60 px-6 py-4">
              <h3 className="font-extrabold text-noite">{fase}</h3>
            </div>

            <div className="divide-y divide-slate-100">
              {daFase.map((t) => {
                const aguardaRevisao =
                  t.done && !t.reviewed && t.owner === "cliente";
                return (
                  <div key={t.id} className="flex items-start gap-3 px-6 py-4">
                    <button
                      onClick={() => aoAlternarFeita(t.id, !t.done)}
                      className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-md border-2 transition ${
                        t.done
                          ? "border-emerald-500 bg-emerald-500 text-white"
                          : "border-slate-300 text-transparent hover:border-pink"
                      }`}
                    >
                      <Check size={14} strokeWidth={3} />
                    </button>

                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm font-semibold ${
                          t.done
                            ? "text-slate-400 line-through"
                            : "text-slate-800"
                        }`}
                      >
                        {t.title}
                      </p>
                      {t.description && (
                        <p className="mt-0.5 text-xs text-slate-500">
                          {t.description}
                        </p>
                      )}

                      <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 font-semibold">
                          <User size={11} />
                          {t.owner === "cliente" ? "Cliente" : "Eu"}
                        </span>
                        {t.due_date && (
                          <span className="inline-flex items-center gap-1">
                            <Clock size={11} />
                            {new Date(t.due_date).toLocaleDateString("pt-PT")}
                          </span>
                        )}
                        {t.done_at && (
                          <span className="inline-flex items-center gap-1 text-emerald-600">
                            <CircleCheck size={11} />
                            feita a{" "}
                            {new Date(t.done_at).toLocaleDateString("pt-PT")}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      {aguardaRevisao && (
                        <button
                          onClick={() => aoMarcarRevista(t.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-dourado px-2.5 py-1.5 text-[11px] font-bold text-noite transition hover:bg-dourado/80"
                          title="Já analisei este trabalho"
                        >
                          <Eye size={12} />
                          Rever
                        </button>
                      )}
                      <button
                        onClick={() => aoRemover(t.id)}
                        className="rounded-lg p-1.5 text-slate-300 transition hover:bg-rose-50 hover:text-rose-600"
                        title="Apagar tarefa"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                );
              })}

              <form
                className="flex gap-2 px-6 py-3.5"
                onSubmit={(e) => {
                  e.preventDefault();
                  const v = (novos[fase] ?? "").trim();
                  if (!v) return;
                  aoAdicionar(fase, v);
                  setNovos((n) => ({ ...n, [fase]: "" }));
                }}
              >
                <input
                  className="input"
                  placeholder="Acrescentar tarefa a esta fase…"
                  value={novos[fase] ?? ""}
                  onChange={(e) =>
                    setNovos((n) => ({ ...n, [fase]: e.target.value }))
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
