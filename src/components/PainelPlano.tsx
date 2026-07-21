import { useEffect, useState } from "react";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  MessageCircle,
  Send,
  Sparkles,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import type { Consultation, Plan } from "@/lib/types";
import { Seccao } from "./campos";

type Props = {
  consulta: Consultation;
  planos: Plan[];
  aGerar: boolean;
  aoGerar: () => void;
  aoRecarregar: () => Promise<void>;
  userId?: string;
  demo?: boolean;
};

type Convite = {
  id: string;
  email: string;
  token: string;
  accepted_at: string | null;
};

export default function PainelPlano({
  consulta,
  planos,
  aGerar,
  aoGerar,
  aoRecarregar,
  userId,
  demo = false,
}: Props) {
  const [convite, setConvite] = useState<Convite | null>(null);
  const [aConvidar, setAConvidar] = useState(false);
  const [copiado, setCopiado] = useState(false);

  const atual = planos[0];

  useEffect(() => {
    if (demo) return;
    supabase
      .from("cons_invites")
      .select("id, email, token, accepted_at")
      .eq("consultation_id", consulta.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle()
      .then(({ data }) => setConvite(data as Convite | null));
  }, [consulta.id]);

  const linkConvite = convite
    ? `${window.location.origin}/convite/${convite.token}`
    : null;

  function abrirPlano() {
    if (!atual?.html) return;
    const blob = new Blob([atual.html], { type: "text/html" });
    window.open(URL.createObjectURL(blob), "_blank");
  }

  function descarregar() {
    if (!atual?.html) return;
    const blob = new Blob([atual.html], { type: "text/html" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `plano-${consulta.business_name.toLowerCase().replace(/\s+/g, "-")}.html`;
    a.click();
  }

  async function publicar() {
    if (!atual) return;
    await supabase
      .from("cons_plans")
      .update({ estado: "final" })
      .eq("id", atual.id);
    await supabase
      .from("cons_consultations")
      .update({ status: "entregue" })
      .eq("id", consulta.id);
    await aoRecarregar();
  }

  async function criarConvite() {
    if (!consulta.email) {
      alert("Preenche primeiro o email da cliente, no separador Negócio.");
      return;
    }
    setAConvidar(true);
    const token = crypto.randomUUID().replace(/-/g, "");
    const { data, error } = await supabase
      .from("cons_invites")
      .insert({
        consultation_id: consulta.id,
        email: consulta.email,
        name: consulta.contact_name,
        token,
        created_by: userId,
      })
      .select("id, email, token, accepted_at")
      .single();
    setAConvidar(false);
    if (error) {
      alert(`Não consegui criar o convite: ${error.message}`);
      return;
    }
    setConvite(data as Convite);
  }

  function copiarLink() {
    if (!linkConvite) return;
    navigator.clipboard.writeText(linkConvite);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  }

  function enviarWhatsApp() {
    if (!linkConvite) return;
    const numero = (consulta.phone ?? "").replace(/\D/g, "");
    const texto = encodeURIComponent(
      `Olá${consulta.contact_name ? ` ${consulta.contact_name}` : ""}! ` +
        `Já está pronto o plano de trabalho do ${consulta.business_name}. ` +
        `Entra aqui para veres e ires marcando o que já fizeste: ${linkConvite}`,
    );
    window.open(
      numero
        ? `https://wa.me/${numero}?text=${texto}`
        : `https://wa.me/?text=${texto}`,
      "_blank",
    );
  }

  return (
    <div className="space-y-6">
      <Seccao
        titulo="Plano de trabalho"
        descricao="Gerado a partir de tudo o que recolheste na reunião."
        acao={
          <button
            onClick={aoGerar}
            className="btn-dark shrink-0"
            disabled={aGerar}
          >
            <Sparkles size={16} />
            {aGerar ? "A escrever…" : atual ? "Gerar de novo" : "Gerar plano"}
          </button>
        }
      >
        {!atual ? (
          <p className="rounded-xl bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
            Ainda não há plano. Carrega em Gerar plano quando tiveres a reunião
            fechada.
          </p>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs">
              <span
                className={`rounded-full px-2.5 py-1 font-bold ${
                  atual.estado === "final"
                    ? "bg-menta/60 text-emerald-800"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {atual.estado === "final" ? "Entregue" : "Rascunho"}
              </span>
              <span className="text-slate-400">
                versão {atual.version} ·{" "}
                {new Date(atual.created_at).toLocaleDateString("pt-PT")}
              </span>
            </div>

            {atual.resumo && (
              <p className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
                {atual.resumo}
              </p>
            )}

            <div className="flex flex-wrap gap-2">
              <button onClick={abrirPlano} className="btn-ghost">
                <ExternalLink size={15} />
                Ver plano
              </button>
              <button onClick={descarregar} className="btn-ghost">
                <Download size={15} />
                Descarregar
              </button>
              {atual.estado !== "final" && !demo && (
                <button onClick={publicar} className="btn-primary">
                  <Check size={15} />
                  Marcar como entregue
                </button>
              )}
            </div>

            {atual.estado !== "final" && (
              <p className="text-xs text-slate-500">
                A cliente só vê o plano depois de o marcares como entregue.
              </p>
            )}
          </div>
        )}
      </Seccao>

      {demo ? null : (
        <Seccao
          titulo="Acesso da cliente"
          descricao="O link onde ela vê as tarefas e marca o que já está feito."
        >
          {!convite ? (
            <div className="space-y-3">
              <p className="text-sm text-slate-600">
                Cria o convite para {consulta.email || "a cliente"} e envia-lho.
                Ela escolhe uma palavra-passe e fica com acesso ao plano dela.
              </p>
              <button
                onClick={criarConvite}
                className="btn-primary"
                disabled={aConvidar}
              >
                <Send size={15} />
                {aConvidar ? "A criar…" : "Criar convite"}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs">
                <span
                  className={`rounded-full px-2.5 py-1 font-bold ${
                    convite.accepted_at
                      ? "bg-menta/60 text-emerald-800"
                      : "bg-dourado/30 text-noite"
                  }`}
                >
                  {convite.accepted_at ? "Já entrou" : "À espera que ela entre"}
                </span>
                <span className="text-slate-400">{convite.email}</span>
              </div>

              <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
                <code className="min-w-0 flex-1 truncate text-xs text-slate-600">
                  {linkConvite}
                </code>
                <button
                  onClick={copiarLink}
                  className="shrink-0 rounded-lg p-1.5 text-slate-500 transition hover:bg-white hover:text-pink"
                  title="Copiar"
                >
                  {copiado ? (
                    <Check size={15} className="text-emerald-600" />
                  ) : (
                    <Copy size={15} />
                  )}
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                <button onClick={enviarWhatsApp} className="btn-primary">
                  <MessageCircle size={15} />
                  Enviar por WhatsApp
                </button>
                <button
                  onClick={criarConvite}
                  className="btn-ghost"
                  disabled={aConvidar}
                >
                  Gerar novo link
                </button>
              </div>
            </div>
          )}
        </Seccao>
      )}
    </div>
  );
}
