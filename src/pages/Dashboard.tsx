import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  BellRing,
  CalendarDays,
  Instagram,
  LogOut,
  Plus,
  Search,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import { STATUS_LABEL, type Consultation, type Status } from "@/lib/types";
import { semAcentos } from "@/lib/texto";
import { MARCA } from "@/lib/marca";

type Linha = Consultation & {
  total_tarefas: number;
  feitas: number;
  por_rever: number;
};

const CORES_ESTADO: Record<Status, string> = {
  rascunho: "bg-slate-100 text-slate-600",
  analisada: "bg-turquesa/40 text-teal-800",
  plano_gerado: "bg-lilas/60 text-roxo",
  entregue: "bg-pink/15 text-pink",
  concluida: "bg-menta/60 text-emerald-800",
};

export default function Dashboard() {
  const navegar = useNavigate();
  const { sair, user } = useAuth();
  // Modo demonstração (só leitura). Desligado nesta versão — liga se um dia
  // quiseres mostrar a ferramenta a alguém sem deixar mexer.
  const demo = false;
  const [linhas, setLinhas] = useState<Linha[]>([]);
  const [aCarregar, setACarregar] = useState(true);
  const [pesquisa, setPesquisa] = useState("");
  const [aCriar, setACriar] = useState(false);

  async function carregar() {
    setACarregar(true);
    const { data: consultas } = await supabase
      .from("cons_consultations")
      .select("*")
      .order("created_at", { ascending: false });

    const { data: tarefas } = await supabase
      .from("cons_tasks")
      .select("consultation_id, done, reviewed, owner");

    const porConsulta = new Map<
      string,
      { total: number; feitas: number; rever: number }
    >();
    for (const t of tarefas ?? []) {
      const atual = porConsulta.get(t.consultation_id) ?? {
        total: 0,
        feitas: 0,
        rever: 0,
      };
      atual.total += 1;
      if (t.done) atual.feitas += 1;
      if (t.done && !t.reviewed && t.owner === "cliente") atual.rever += 1;
      porConsulta.set(t.consultation_id, atual);
    }

    setLinhas(
      (consultas ?? []).map((c) => {
        const n = porConsulta.get(c.id) ?? { total: 0, feitas: 0, rever: 0 };
        return {
          ...(c as Consultation),
          total_tarefas: n.total,
          feitas: n.feitas,
          por_rever: n.rever,
        };
      }),
    );
    setACarregar(false);
  }

  useEffect(() => {
    carregar();
  }, []);

  async function novaConsultoria() {
    setACriar(true);
    const { data, error } = await supabase
      .from("cons_consultations")
      .insert({ business_name: "Nova consultoria", created_by: user?.id })
      .select("id")
      .single();
    setACriar(false);
    if (error) {
      alert(`Não consegui criar: ${error.message}`);
      return;
    }
    navegar(`/consulta/${data.id}`);
  }

  const filtradas = pesquisa
    ? linhas.filter((l) =>
        semAcentos(
          `${l.business_name} ${l.contact_name ?? ""} ${l.instagram ?? ""}`,
        ).includes(semAcentos(pesquisa)),
      )
    : linhas;

  const totalPorRever = linhas.reduce((s, l) => s + l.por_rever, 0);

  return (
    <div className="min-h-screen">
      <header className="bg-noite">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <div>
            <h1 className="text-xl font-black text-white">Consultoria</h1>
            <p className="text-xs text-white/50">{MARCA}</p>
          </div>
          <div className="flex items-center gap-3">
            {totalPorRever > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-dourado px-3 py-1.5 text-xs font-bold text-noite">
                <BellRing size={14} />
                {totalPorRever} {totalPorRever === 1 ? "tarefa" : "tarefas"} por
                rever
              </span>
            )}
            <button
              onClick={sair}
              className="rounded-lg p-2 text-white/60 transition hover:bg-white/10 hover:text-white"
              title="Terminar sessão"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-8">
        {demo && (
          <div className="mb-6 rounded-2xl bg-lilas/40 px-5 py-4 text-sm text-roxo">
            <span className="font-bold">Modo demonstração.</span> Estás a
            explorar a ferramenta com uma consultoria de exemplo. Vê tudo à
            vontade, nada do que mexeres fica gravado.
          </div>
        )}
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs">
            <Search
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              className="input pl-9"
              placeholder="Procurar cliente…"
              value={pesquisa}
              onChange={(e) => setPesquisa(e.target.value)}
            />
          </div>
          {!demo && (
            <button
              onClick={novaConsultoria}
              className="btn-primary"
              disabled={aCriar}
            >
              <Plus size={16} />
              {aCriar ? "A criar…" : "Nova consultoria"}
            </button>
          )}
        </div>

        {aCarregar ? (
          <p className="py-16 text-center text-slate-400">A carregar…</p>
        ) : filtradas.length === 0 ? (
          <div className="card p-12 text-center">
            <h2 className="text-lg font-bold text-noite">
              {pesquisa ? "Nada encontrado" : "Ainda não há consultorias"}
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              {pesquisa
                ? "Tenta outro nome."
                : "Cria a primeira e leva-a aberta para a reunião."}
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtradas.map((l) => {
              const percentagem = l.total_tarefas
                ? Math.round((l.feitas / l.total_tarefas) * 100)
                : 0;
              return (
                <button
                  key={l.id}
                  onClick={() => navegar(`/consulta/${l.id}`)}
                  className="card p-5 text-left transition hover:border-pink/40 hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-bold leading-tight text-noite">
                      {l.business_name}
                    </h3>
                    {l.por_rever > 0 && (
                      <span className="shrink-0 rounded-full bg-dourado px-2 py-0.5 text-[11px] font-bold text-noite">
                        {l.por_rever} por rever
                      </span>
                    )}
                  </div>

                  {l.business_area && (
                    <p className="mt-1 text-sm text-slate-500">
                      {l.business_area}
                    </p>
                  )}

                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span
                      className={`rounded-full px-2.5 py-1 font-semibold ${CORES_ESTADO[l.status]}`}
                    >
                      {STATUS_LABEL[l.status]}
                    </span>
                    {l.instagram && (
                      <span className="inline-flex items-center gap-1">
                        <Instagram size={13} />@{l.instagram.replace(/^@/, "")}
                      </span>
                    )}
                    {l.meeting_date && (
                      <span className="inline-flex items-center gap-1">
                        <CalendarDays size={13} />
                        {new Date(l.meeting_date).toLocaleDateString("pt-PT")}
                      </span>
                    )}
                  </div>

                  {l.total_tarefas > 0 && (
                    <div className="mt-4">
                      <div className="mb-1.5 flex justify-between text-xs text-slate-500">
                        <span>
                          {l.feitas} de {l.total_tarefas} feitas
                        </span>
                        <span className="font-semibold">{percentagem}%</span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-pink transition-all"
                          style={{ width: `${percentagem}%` }}
                        />
                      </div>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
