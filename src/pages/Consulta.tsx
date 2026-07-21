import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Building2,
  CheckSquare,
  ClipboardList,
  FileText,
  Lightbulb,
  ListChecks,
  Target,
  TrendingUp,
  UserCircle2,
} from "lucide-react";
import { supabase, callFunction } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import {
  ANALISE_ITEM_POR_KEY,
  PERFIL_CLIENTE_ESCALAS,
  RATINGS_QUE_VIRAM_MELHORIA,
  type Rating,
} from "@/lib/analiseSchema";
import { limparHandle } from "@/lib/texto";
import type {
  AnalysisItem,
  CalendarIdea,
  Competitor,
  Consultation,
  IdeaKind,
  Plan,
  Task,
} from "@/lib/types";
import { CampoTexto, Escala, Seccao } from "@/components/campos";
import AnalisePerfil from "@/components/AnalisePerfil";
import Concorrentes from "@/components/Concorrentes";
import Calendario from "@/components/Calendario";
import Tarefas from "@/components/Tarefas";
import PainelPlano from "@/components/PainelPlano";

const PASSOS = [
  { key: "negocio", label: "Negócio", icone: Building2 },
  { key: "perfil", label: "Análise do perfil", icone: ClipboardList },
  { key: "melhorias", label: "Melhorias", icone: TrendingUp },
  { key: "concorrentes", label: "Concorrentes", icone: Target },
  { key: "calendario", label: "Calendário", icone: Lightbulb },
  { key: "cliente", label: "Perfil do cliente", icone: UserCircle2 },
  { key: "plano", label: "Plano", icone: FileText },
  { key: "tarefas", label: "Tarefas", icone: ListChecks },
] as const;

type PassoKey = (typeof PASSOS)[number]["key"];

const AVISO_DEMO_IA =
  "No modo de demonstração as ações com IA estão desligadas. O resto podes explorar à vontade.";

export default function Consulta() {
  const { id = "" } = useParams();
  const navegar = useNavigate();
  const { user } = useAuth();
  // Modo demonstração (só leitura) — desligado nesta versão.
  const demo = false;

  const [passo, setPasso] = useState<PassoKey>("negocio");
  const [consulta, setConsulta] = useState<Consultation | null>(null);
  const [analise, setAnalise] = useState<AnalysisItem[]>([]);
  const [concorrentes, setConcorrentes] = useState<Competitor[]>([]);
  const [ideias, setIdeias] = useState<CalendarIdea[]>([]);
  const [planos, setPlanos] = useState<Plan[]>([]);
  const [tarefas, setTarefas] = useState<Task[]>([]);
  const [aCarregar, setACarregar] = useState(true);

  const [aPreAnalisar, setAPreAnalisar] = useState(false);
  const [aAnalisarConcorrente, setAAnalisarConcorrente] = useState<
    string | null
  >(null);
  const [aSugerir, setASugerir] = useState(false);
  const [aGerar, setAGerar] = useState(false);

  async function carregar() {
    const [c, a, k, i, p, t] = await Promise.all([
      supabase.from("cons_consultations").select("*").eq("id", id).single(),
      supabase
        .from("cons_analysis_items")
        .select("*")
        .eq("consultation_id", id),
      supabase
        .from("cons_competitors")
        .select("*")
        .eq("consultation_id", id)
        .order("position"),
      supabase
        .from("cons_calendar_ideas")
        .select("*")
        .eq("consultation_id", id)
        .order("position"),
      supabase
        .from("cons_plans")
        .select("*")
        .eq("consultation_id", id)
        .order("version", { ascending: false }),
      supabase
        .from("cons_tasks")
        .select("*")
        .eq("consultation_id", id)
        .order("position"),
    ]);

    if (c.error) {
      alert("Não encontrei esta consultoria.");
      navegar("/");
      return;
    }

    setConsulta(c.data as Consultation);
    setAnalise((a.data ?? []) as AnalysisItem[]);
    setConcorrentes((k.data ?? []) as Competitor[]);
    setIdeias((i.data ?? []) as CalendarIdea[]);
    setPlanos((p.data ?? []) as Plan[]);
    setTarefas((t.data ?? []) as Task[]);
    setACarregar(false);
  }

  useEffect(() => {
    carregar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // --- gravações -----------------------------------------------------------

  async function gravarConsulta(campos: Partial<Consultation>) {
    setConsulta((c) => (c ? { ...c, ...campos } : c));
    if (demo) return;
    const { error } = await supabase
      .from("cons_consultations")
      .update(campos)
      .eq("id", id);
    if (error) alert(`Não gravei: ${error.message}`);
  }

  async function gravarItemAnalise(
    itemKey: string,
    section: string,
    campos: { rating?: Rating; notes?: string },
  ) {
    // A mão da gestora manda sobre a sugestão da IA.
    const linha = {
      consultation_id: id,
      item_key: itemKey,
      section,
      source: "manual" as const,
      ...campos,
    };

    setAnalise((atual) => {
      const existente = atual.find((i) => i.item_key === itemKey);
      if (existente) {
        return atual.map((i) =>
          i.item_key === itemKey ? { ...i, ...campos, source: "manual" } : i,
        );
      }
      return [
        ...atual,
        {
          id: `temp-${itemKey}`,
          consultation_id: id,
          section,
          item_key: itemKey,
          rating: campos.rating ?? null,
          notes: campos.notes ?? null,
          source: "manual",
        },
      ];
    });

    if (demo) return;

    const { data, error } = await supabase
      .from("cons_analysis_items")
      .upsert(linha, { onConflict: "consultation_id,item_key" })
      .select()
      .single();

    if (error) {
      alert(`Não gravei a avaliação: ${error.message}`);
      return;
    }
    // Troca a linha provisória pela real, para as edições seguintes terem id.
    setAnalise((atual) =>
      atual.map((i) => (i.item_key === itemKey ? (data as AnalysisItem) : i)),
    );
  }

  // --- IA ------------------------------------------------------------------

  async function preAnalisar() {
    if (demo) {
      alert(AVISO_DEMO_IA);
      return;
    }
    if (!consulta?.instagram) return;
    setAPreAnalisar(true);
    try {
      await callFunction("analisar-perfil", {
        consultation_id: id,
        instagram: limparHandle(consulta.instagram),
        tipo: "cliente",
      });
      await carregar();
      setPasso("perfil");
    } catch (e: unknown) {
      alert(
        `A pré-análise falhou: ${
          e instanceof Error ? e.message : "erro desconhecido"
        }. Podes preencher à mão na mesma.`,
      );
    } finally {
      setAPreAnalisar(false);
    }
  }

  async function analisarConcorrente(concorrenteId: string) {
    if (demo) {
      alert(AVISO_DEMO_IA);
      return;
    }
    const c = concorrentes.find((x) => x.id === concorrenteId);
    if (!c) return;
    setAAnalisarConcorrente(concorrenteId);
    try {
      await callFunction("analisar-perfil", {
        consultation_id: id,
        instagram: c.handle,
        tipo: "concorrente",
        competitor_id: concorrenteId,
      });
      await carregar();
    } catch (e: unknown) {
      alert(
        `Não consegui ver esse perfil: ${e instanceof Error ? e.message : "erro"}`,
      );
    } finally {
      setAAnalisarConcorrente(null);
    }
  }

  async function sugerirTemas() {
    if (demo) {
      alert(AVISO_DEMO_IA);
      return;
    }
    setASugerir(true);
    try {
      await callFunction("sugerir-temas", { consultation_id: id });
      await carregar();
    } catch (e: unknown) {
      alert(`Não consegui sugerir: ${e instanceof Error ? e.message : "erro"}`);
    } finally {
      setASugerir(false);
    }
  }

  async function gerarPlano() {
    if (demo) {
      alert(AVISO_DEMO_IA);
      return;
    }
    setAGerar(true);
    try {
      await callFunction("gerar-plano", { consultation_id: id });
      await carregar();
      setPasso("plano");
    } catch (e: unknown) {
      alert(
        `Não consegui gerar o plano: ${e instanceof Error ? e.message : "erro"}`,
      );
    } finally {
      setAGerar(false);
    }
  }

  // --- derivados -----------------------------------------------------------

  const analisePorKey = useMemo(
    () => Object.fromEntries(analise.map((i) => [i.item_key, i])),
    [analise],
  );

  const melhorias = useMemo(
    () =>
      analise
        .filter(
          (i) => i.rating && RATINGS_QUE_VIRAM_MELHORIA.includes(i.rating),
        )
        .map((i) => ({
          ...i,
          label: ANALISE_ITEM_POR_KEY[i.item_key]?.label ?? i.item_key,
          seccao: ANALISE_ITEM_POR_KEY[i.item_key]?.sectionTitulo ?? i.section,
        })),
    [analise],
  );

  if (aCarregar || !consulta) {
    return (
      <div className="grid min-h-screen place-items-center text-slate-400">
        A carregar…
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-6 py-4">
          <button
            onClick={() => navegar("/")}
            className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100"
          >
            <ArrowLeft size={18} />
          </button>
          <div className="min-w-0 flex-1">
            <input
              className="w-full truncate border-none bg-transparent p-0 text-lg font-black text-noite outline-none focus:ring-0"
              value={consulta.business_name}
              onChange={(e) =>
                setConsulta({ ...consulta, business_name: e.target.value })
              }
              onBlur={(e) => gravarConsulta({ business_name: e.target.value })}
            />
          </div>
          <button
            onClick={gerarPlano}
            className="btn-primary shrink-0"
            disabled={aGerar}
          >
            <CheckSquare size={16} />
            {aGerar ? "A escrever o plano…" : "Gerar plano"}
          </button>
        </div>
      </header>

      <div className="mx-auto flex max-w-6xl gap-8 px-6 py-8">
        <nav className="hidden w-52 shrink-0 lg:block">
          <div className="sticky top-24 space-y-1">
            {PASSOS.map((p) => {
              const Icone = p.icone;
              const ativo = passo === p.key;
              return (
                <button
                  key={p.key}
                  onClick={() => setPasso(p.key)}
                  className={`flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                    ativo
                      ? "bg-noite text-white"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <Icone size={16} />
                  {p.label}
                </button>
              );
            })}
          </div>
        </nav>

        <main className="min-w-0 flex-1 space-y-6">
          {demo && (
            <div className="rounded-2xl bg-lilas/40 px-5 py-4 text-sm text-roxo">
              <span className="font-bold">Modo demonstração.</span> Podes mexer
              em tudo para veres como funciona, nada fica gravado.
            </div>
          )}
          {/* Navegação em ecrãs pequenos */}
          <div className="-mx-6 flex gap-2 overflow-x-auto px-6 pb-1 lg:hidden">
            {PASSOS.map((p) => (
              <button
                key={p.key}
                onClick={() => setPasso(p.key)}
                className={`shrink-0 rounded-full px-3.5 py-2 text-xs font-bold transition ${
                  passo === p.key
                    ? "bg-noite text-white"
                    : "bg-white text-slate-600 border border-slate-200"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {passo === "negocio" && (
            <>
              <Seccao
                titulo="Área de negócio"
                descricao="O que o cliente faz, pelas palavras dele."
              >
                <div className="space-y-4">
                  <CampoTexto
                    label="Área de negócio"
                    valor={consulta.business_area}
                    aoGravar={(v) => gravarConsulta({ business_area: v })}
                    placeholder="Ex: estética avançada em Lisboa"
                  />
                  <div className="grid gap-4 sm:grid-cols-2">
                    <CampoTexto
                      label="Pessoa de contacto"
                      valor={consulta.contact_name}
                      aoGravar={(v) => gravarConsulta({ contact_name: v })}
                    />
                    <CampoTexto
                      label="Email"
                      type="email"
                      valor={consulta.email}
                      aoGravar={(v) => gravarConsulta({ email: v })}
                      dica="É para aqui que vai o convite do plano."
                    />
                    <CampoTexto
                      label="Telemóvel"
                      valor={consulta.phone}
                      aoGravar={(v) => gravarConsulta({ phone: v })}
                    />
                    <CampoTexto
                      label="Instagram"
                      valor={consulta.instagram}
                      aoGravar={(v) =>
                        gravarConsulta({ instagram: limparHandle(v) })
                      }
                      placeholder="sem o @"
                      dica="A pré-análise da IA precisa disto."
                    />
                    <CampoTexto
                      label="Facebook"
                      valor={consulta.facebook}
                      aoGravar={(v) => gravarConsulta({ facebook: v })}
                    />
                    <CampoTexto
                      label="Site"
                      valor={consulta.website}
                      aoGravar={(v) => gravarConsulta({ website: v })}
                    />
                  </div>
                </div>
              </Seccao>

              <Seccao
                titulo="Público-alvo"
                descricao="Quem o cliente quer atingir com as redes sociais."
              >
                <CampoTexto
                  valor={consulta.target_audience}
                  aoGravar={(v) => gravarConsulta({ target_audience: v })}
                  placeholder="Idade, onde vive, o que procura, o que a trava…"
                  linhas={4}
                />
              </Seccao>

              <Seccao
                titulo="Objetivo com as redes sociais"
                descricao="O que o cliente quer mesmo que aconteça."
              >
                <CampoTexto
                  valor={consulta.goals}
                  aoGravar={(v) => gravarConsulta({ goals: v })}
                  placeholder="Ex: encher a agenda de marcações às terças e quartas"
                  linhas={3}
                />
              </Seccao>
            </>
          )}

          {passo === "perfil" && (
            <AnalisePerfil
              itens={analisePorKey}
              aoAvaliar={(k, s, r) => gravarItemAnalise(k, s, { rating: r })}
              aoAnotar={(k, s, n) => gravarItemAnalise(k, s, { notes: n })}
              aoPreAnalisar={preAnalisar}
              aPreAnalisar={aPreAnalisar}
              temInstagram={!!consulta.instagram}
            />
          )}

          {passo === "melhorias" && (
            <Seccao
              titulo="Melhorias"
              descricao="Tudo o que marcaste como a melhorar ou inexistente. Esta lista faz-se sozinha."
            >
              {melhorias.length === 0 ? (
                <p className="rounded-xl bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
                  Ainda não há nada marcado como a melhorar. Passa pela análise
                  do perfil primeiro.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {melhorias.map((m) => (
                    <li
                      key={m.item_key}
                      className="flex items-start gap-3 rounded-xl border border-slate-200 px-4 py-3"
                    >
                      <span
                        className={`mt-1 h-2 w-2 shrink-0 rounded-full ${
                          m.rating === "inexistente"
                            ? "bg-rose-500"
                            : "bg-amber-500"
                        }`}
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-800">
                          {m.label}
                          <span className="ml-2 text-xs font-normal text-slate-400">
                            {m.seccao}
                          </span>
                        </p>
                        {m.notes && (
                          <p className="mt-0.5 text-xs text-slate-500">
                            {m.notes}
                          </p>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Seccao>
          )}

          {passo === "concorrentes" && (
            <Seccao
              titulo="Concorrentes"
              descricao="O que andam a fazer no conteúdo e nos stories."
            >
              <Concorrentes
                concorrentes={concorrentes}
                aAnalisar={aAnalisarConcorrente}
                aoAnalisar={analisarConcorrente}
                aoAdicionar={async (handle) => {
                  if (demo) {
                    setConcorrentes((c) => [
                      ...c,
                      {
                        id: `demo-${handle}`,
                        consultation_id: id,
                        handle,
                        position: c.length,
                      } as Competitor,
                    ]);
                    return;
                  }
                  const { data } = await supabase
                    .from("cons_competitors")
                    .insert({
                      consultation_id: id,
                      handle,
                      position: concorrentes.length,
                    })
                    .select()
                    .single();
                  if (data) setConcorrentes((c) => [...c, data as Competitor]);
                }}
                aoAtualizar={async (cid, campos) => {
                  setConcorrentes((c) =>
                    c.map((x) => (x.id === cid ? { ...x, ...campos } : x)),
                  );
                  if (demo) return;
                  await supabase
                    .from("cons_competitors")
                    .update(campos)
                    .eq("id", cid);
                }}
                aoRemover={async (cid) => {
                  setConcorrentes((c) => c.filter((x) => x.id !== cid));
                  if (demo) return;
                  await supabase
                    .from("cons_competitors")
                    .delete()
                    .eq("id", cid);
                }}
              />
            </Seccao>
          )}

          {passo === "calendario" && (
            <Calendario
              ideias={ideias}
              aSugerir={aSugerir}
              aoSugerir={sugerirTemas}
              aoAdicionar={async (kind: IdeaKind, titulo) => {
                if (demo) {
                  setIdeias((i) => [
                    ...i,
                    {
                      id: `demo-${kind}-${titulo}`,
                      consultation_id: id,
                      kind,
                      title: titulo,
                      selected: true,
                      source: "manual",
                      position: i.filter((x) => x.kind === kind).length,
                    } as CalendarIdea,
                  ]);
                  return;
                }
                const { data } = await supabase
                  .from("cons_calendar_ideas")
                  .insert({
                    consultation_id: id,
                    kind,
                    title: titulo,
                    selected: true,
                    position: ideias.filter((i) => i.kind === kind).length,
                  })
                  .select()
                  .single();
                if (data) setIdeias((i) => [...i, data as CalendarIdea]);
              }}
              aoAlternar={async (ideiaId, selected) => {
                setIdeias((i) =>
                  i.map((x) => (x.id === ideiaId ? { ...x, selected } : x)),
                );
                if (demo) return;
                await supabase
                  .from("cons_calendar_ideas")
                  .update({ selected })
                  .eq("id", ideiaId);
              }}
              aoRemover={async (ideiaId) => {
                setIdeias((i) => i.filter((x) => x.id !== ideiaId));
                if (demo) return;
                await supabase
                  .from("cons_calendar_ideas")
                  .delete()
                  .eq("id", ideiaId);
              }}
            />
          )}

          {passo === "cliente" && (
            <Seccao
              titulo="Perfil do cliente"
              descricao="Saber com quem estamos a trabalhar muda o plano que vamos escrever."
            >
              <div className="space-y-5">
                {PERFIL_CLIENTE_ESCALAS.map((escala) => (
                  <Escala
                    key={escala.key}
                    label={escala.label}
                    min={escala.min}
                    max={escala.max}
                    valor={consulta.client_profile?.[escala.key]}
                    aoMudar={(v) =>
                      gravarConsulta({
                        client_profile: {
                          ...consulta.client_profile,
                          [escala.key]: v,
                        },
                      })
                    }
                  />
                ))}

                <CampoTexto
                  label="Notas sobre o cliente"
                  valor={consulta.client_profile?.notes ?? ""}
                  aoGravar={(v) =>
                    gravarConsulta({
                      client_profile: { ...consulta.client_profile, notes: v },
                    })
                  }
                  placeholder="Tem medo da câmara, não sabe editar, já tentou sozinha e desistiu…"
                  linhas={3}
                />
              </div>
            </Seccao>
          )}

          {passo === "plano" && (
            <PainelPlano
              consulta={consulta}
              planos={planos}
              aGerar={aGerar}
              aoGerar={gerarPlano}
              aoRecarregar={carregar}
              userId={user?.id}
              demo={demo}
            />
          )}

          {passo === "tarefas" && (
            <Seccao
              titulo="Tarefas"
              descricao="O que a cliente marca como feito aparece aqui para tu analisares."
            >
              <Tarefas
                tarefas={tarefas}
                aoAlternarFeita={async (tid, done) => {
                  setTarefas((t) =>
                    t.map((x) => (x.id === tid ? { ...x, done } : x)),
                  );
                  if (demo) return;
                  await supabase
                    .from("cons_tasks")
                    .update({ done })
                    .eq("id", tid);
                  await carregar();
                }}
                aoMarcarRevista={async (tid) => {
                  setTarefas((t) =>
                    t.map((x) => (x.id === tid ? { ...x, reviewed: true } : x)),
                  );
                  if (demo) return;
                  await supabase
                    .from("cons_tasks")
                    .update({
                      reviewed: true,
                      reviewed_at: new Date().toISOString(),
                    })
                    .eq("id", tid);
                }}
                aoAdicionar={async (fase, titulo) => {
                  if (demo) {
                    setTarefas((t) => [
                      ...t,
                      {
                        id: `demo-${titulo}`,
                        consultation_id: id,
                        phase: fase,
                        title: titulo,
                        owner: "cliente",
                        done: false,
                        reviewed: false,
                        position: t.length,
                      } as Task,
                    ]);
                    return;
                  }
                  const { data } = await supabase
                    .from("cons_tasks")
                    .insert({
                      consultation_id: id,
                      phase: fase,
                      title: titulo,
                      position: tarefas.length,
                    })
                    .select()
                    .single();
                  if (data) setTarefas((t) => [...t, data as Task]);
                }}
                aoRemover={async (tid) => {
                  setTarefas((t) => t.filter((x) => x.id !== tid));
                  if (demo) return;
                  await supabase.from("cons_tasks").delete().eq("id", tid);
                }}
              />
            </Seccao>
          )}
        </main>
      </div>
    </div>
  );
}
