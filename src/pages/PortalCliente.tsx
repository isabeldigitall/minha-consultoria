import { useEffect, useState } from "react";
import { Check, FileText, LogOut, PartyPopper } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import type { Consultation, Plan, Task } from "@/lib/types";

export default function PortalCliente() {
  const { consultationId, sair } = useAuth();
  const [consulta, setConsulta] = useState<Consultation | null>(null);
  const [plano, setPlano] = useState<Plan | null>(null);
  const [tarefas, setTarefas] = useState<Task[]>([]);
  const [aCarregar, setACarregar] = useState(true);
  const [aGravar, setAGravar] = useState<string | null>(null);

  useEffect(() => {
    if (!consultationId) return;
    Promise.all([
      supabase
        .from("cons_consultations")
        .select("*")
        .eq("id", consultationId)
        .single(),
      supabase
        .from("cons_plans")
        .select("*")
        .eq("consultation_id", consultationId)
        .eq("estado", "final")
        .order("version", { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from("cons_tasks")
        .select("*")
        .eq("consultation_id", consultationId)
        .eq("owner", "cliente")
        .order("position"),
    ]).then(([c, p, t]) => {
      setConsulta(c.data as Consultation);
      setPlano(p.data as Plan | null);
      setTarefas((t.data ?? []) as Task[]);
      setACarregar(false);
    });
  }, [consultationId]);

  async function alternar(tarefa: Task) {
    const novo = !tarefa.done;
    setAGravar(tarefa.id);
    setTarefas((ts) =>
      ts.map((t) => (t.id === tarefa.id ? { ...t, done: novo } : t)),
    );

    const { error } = await supabase
      .from("cons_tasks")
      .update({ done: novo })
      .eq("id", tarefa.id);

    setAGravar(null);

    if (error) {
      // Repõe o estado anterior para o ecrã não mentir.
      setTarefas((ts) =>
        ts.map((t) => (t.id === tarefa.id ? { ...t, done: !novo } : t)),
      );
      alert("Não consegui gravar. Tenta outra vez daqui a pouco.");
    }
  }

  function verPlano() {
    if (!plano?.html) return;
    const blob = new Blob([plano.html], { type: "text/html" });
    window.open(URL.createObjectURL(blob), "_blank");
  }

  if (aCarregar) {
    return (
      <div className="grid min-h-screen place-items-center text-slate-400">
        A carregar…
      </div>
    );
  }

  const feitas = tarefas.filter((t) => t.done).length;
  const percentagem = tarefas.length
    ? Math.round((feitas / tarefas.length) * 100)
    : 0;
  const fases = [...new Set(tarefas.map((t) => t.phase))];
  const tudoFeito = tarefas.length > 0 && feitas === tarefas.length;

  return (
    <div className="min-h-screen">
      <header className="bg-noite">
        <div className="mx-auto max-w-2xl px-6 py-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-pink">
                O teu plano de trabalho
              </p>
              <h1 className="mt-1 text-2xl font-black text-white">
                {consulta?.business_name}
              </h1>
            </div>
            <button
              onClick={sair}
              className="rounded-lg p-2 text-white/50 transition hover:bg-white/10 hover:text-white"
              title="Sair"
            >
              <LogOut size={18} />
            </button>
          </div>

          {tarefas.length > 0 && (
            <div className="mt-6">
              <div className="mb-2 flex justify-between text-sm text-white/70">
                <span>
                  {feitas} de {tarefas.length} feitas
                </span>
                <span className="font-bold text-white">{percentagem}%</span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-pink transition-all duration-500"
                  style={{ width: `${percentagem}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-6 py-8">
        {plano && (
          <button onClick={verPlano} className="btn-ghost mb-6 w-full">
            <FileText size={16} />
            Ver o plano completo
          </button>
        )}

        {tudoFeito && (
          <div className="mb-6 rounded-2xl bg-menta/50 p-5 text-center">
            <PartyPopper className="mx-auto mb-2 text-emerald-700" size={28} />
            <p className="font-bold text-emerald-900">Está tudo feito!</p>
            <p className="mt-1 text-sm text-emerald-800">
              Boa, conseguiste. Vou dar uma olhada a tudo e falamos.
            </p>
          </div>
        )}

        {tarefas.length === 0 ? (
          <div className="card p-10 text-center">
            <h2 className="font-bold text-noite">Ainda não há tarefas</h2>
            <p className="mt-2 text-sm text-slate-500">
              Assim que o teu plano estiver pronto, aparecem aqui.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {fases.map((fase) => {
              const daFase = tarefas.filter((t) => t.phase === fase);
              const feitasFase = daFase.filter((t) => t.done).length;

              return (
                <div key={fase} className="card overflow-hidden">
                  <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/60 px-5 py-4">
                    <h2 className="font-extrabold text-noite">{fase}</h2>
                    <span className="text-xs font-semibold text-slate-500">
                      {feitasFase}/{daFase.length}
                    </span>
                  </div>

                  <div className="divide-y divide-slate-100">
                    {daFase.map((t) => (
                      <button
                        key={t.id}
                        onClick={() => alternar(t)}
                        disabled={aGravar === t.id}
                        className="flex w-full items-start gap-3.5 px-5 py-4 text-left transition hover:bg-slate-50/60 disabled:opacity-60"
                      >
                        <span
                          className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-md border-2 transition ${
                            t.done
                              ? "border-pink bg-pink text-white"
                              : "border-slate-300 text-transparent"
                          }`}
                        >
                          <Check size={14} strokeWidth={3} />
                        </span>

                        <span className="min-w-0 flex-1">
                          <span
                            className={`block text-sm font-semibold ${
                              t.done
                                ? "text-slate-400 line-through"
                                : "text-slate-800"
                            }`}
                          >
                            {t.title}
                          </span>
                          {t.description && (
                            <span className="mt-0.5 block text-xs text-slate-500">
                              {t.description}
                            </span>
                          )}
                          {t.due_date && !t.done && (
                            <span className="mt-1.5 inline-block rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-500">
                              até{" "}
                              {new Date(t.due_date).toLocaleDateString("pt-PT")}
                            </span>
                          )}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <p className="mt-8 text-center text-xs text-slate-400">
          Vai marcando o que fizeres. Eu recebo aviso e vou lá ver.
        </p>
      </main>
    </div>
  );
}
