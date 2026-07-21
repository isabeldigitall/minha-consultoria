// gerar-plano
// O fim da consultoria: lê tudo o que foi recolhido (diagnóstico, público,
// concorrentes, ideias escolhidas) e produz o documento do plano de trabalho
// com a marca da gestora, mais a lista de tarefas que a cliente vai marcar
// como feitas na área dela.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

import { requireGestora } from "../_shared/require-auth.ts";
import { corsHeaders, json } from "../_shared/cors.ts";
import { adminDb } from "../_shared/db.ts";
import { callClaudeJson } from "../_shared/claude.ts";
import { DECK_JS, INICIAL, MARCA_TOPBAR, PLANO_CSS } from "../_shared/brand.ts";
import {
  ANALISE_ITENS,
  RATINGS_QUE_VIRAM_MELHORIA,
} from "../_shared/analise.ts";

const LABEL_POR_KEY: Record<string, string> = Object.fromEntries(
  ANALISE_ITENS.map((i) => [i.key, i.label]),
);
const SECCAO_POR_KEY: Record<string, string> = Object.fromEntries(
  ANALISE_ITENS.map((i) => [i.key, i.section]),
);

const ESCALAS: { key: string; label: string; min: string; max: string }[] = [
  {
    key: "comfort_camera",
    label: "À vontade a aparecer",
    min: "Não quer aparecer",
    max: "Adora a câmara",
  },
  {
    key: "comfort_tools",
    label: "À vontade com ferramentas",
    min: "Precisa de tudo feito",
    max: "Mexe em tudo sozinha",
  },
  {
    key: "digital_awareness",
    label: "Consciência digital",
    min: "Nunca ouviu falar",
    max: "Domina copy, CTA e ganchos",
  },
];

type TaskIA = {
  phase: string;
  title: string;
  description?: string;
  owner: string;
  due_offset_days: number;
};

// ── Prompt ───────────────────────────────────────────────────────────────────

// A identidade da gestora entra no prompt a partir dos secrets da função
// (supabase secrets set GESTORA_NOME=... GESTORA_INSTAGRAM=...).
const GESTORA_NOME = Deno.env.get("GESTORA_NOME") || "a tua Gestora de Redes Sociais";
const GESTORA_IG = Deno.env.get("GESTORA_INSTAGRAM") || "";
const GESTORA = GESTORA_IG ? `${GESTORA_NOME} (@${GESTORA_IG})` : GESTORA_NOME;

const SYSTEM = `És ${GESTORA}, Gestora de Redes Sociais, a escrever o PLANO DE TRABALHO que entrega a uma cliente no fim da consultoria. Escreves na voz da gestora.

TOM:
- Descontraído mas técnico. Prático, direto, encorajador.
- Trata a cliente por "tu" (2.ª pessoa do singular). Nunca "você".
- Expressões que podes usar com naturalidade e sem exagero: "é possível sim", "confia no processo".
- És descomplicada: explicas o porquê de cada coisa em linguagem simples.

REGRAS OBRIGATÓRIAS:
- Escreve em português de Portugal. Moeda EURO (€), nunca R$.
- NUNCA uses travessões (—). Usa vírgulas, dois pontos, parênteses ou "·".
- NUNCA inventes factos, preços, prazos, números ou resultados que não venham no briefing.
- Sem emojis nos slides.
- Nada de generalidades. Tudo o que escreves tem de vir do diagnóstico que te é dado.
- Profissão sempre por extenso: "Gestoras de Redes Sociais".

PRODUZES DUAS COISAS: o documento (html) e a lista de tarefas (tasks).

═══ (a) DOCUMENTO ═══
Devolve APENAS a sequência de blocos <div class="slide">…</div>.
NÃO escrevas <!doctype>, <html>, <head>, <style>, <script> nem CSS: o servidor injeta tudo isso.
NÃO inventes cores nem estilos inline de cor: usa exclusivamente as classes do catálogo.
O primeiro slide leva id="slide-1". Nos slides que não sejam capa nem fecho, inclui a topbar:
<div class="topbar"><div class="brand"><div class="icon">${INICIAL}</div> ${MARCA_TOPBAR}</div><a class="nav-link" href="#slide-1">Voltar ao início</a></div>
O conteúdo vai sempre dentro de <div class="slide-body">.

SECÇÕES, POR ESTA ORDEM (podes dividir uma secção em mais do que um slide se o conteúdo não couber, entre 10 e 16 slides no total):
1. CAPA: nome do negócio.
2. ONDE ESTAMOS HOJE: o diagnóstico do perfil, o que já está bom e o que temos de melhorar.
3. O PÚBLICO QUE QUEREMOS ATINGIR.
4. O QUE OS CONCORRENTES ANDAM A FAZER (se não houver concorrentes no briefing, salta este slide).
5. O QUE VAMOS MUDAR: as melhorias priorizadas, por ordem de impacto.
6. A BIG IDEA DO MÊS e os temas que a articulam.
7. AS DÚVIDAS DO PÚBLICO a responder em conteúdo.
8. O PLANO DE AÇÃO POR FASES: as 3 fases com as tarefas, espelhando exatamente as tasks que devolves.
9. FECHO: uma frase de encorajamento no teu tom.

CATÁLOGO DE LAYOUTS:
- CAPA: <div class="slide" id="slide-1"><div class="cover-bg"><div class="blob blob-1"></div><div class="blob blob-2"></div><div class="blob blob-3"></div></div><div class="topbar"><div class="brand"><div class="icon">${INICIAL}</div> ${MARCA_TOPBAR}</div></div><div class="slide-body"><div class="cover-content"><div class="tag">Plano de Trabalho</div><h1>[Nome do negócio]<span>.</span></h1><p class="subtitle">[Uma frase sobre para onde vamos]</p><p class="client-name">Preparado para <strong style="color:var(--text)">[Cliente]</strong></p></div></div></div>
- TEXTO + PAINEL: <div class="split"><div class="left"><h2 class="section-title">[Título]<span class="accent">.</span></h2><p class="text-body">[Texto]</p></div><div class="right"><div class="hero-panel" style="text-align:left;padding:40px"><h2 style="font-style:normal;font-size:24px;margin-bottom:24px">[Painel]<span class="accent">.</span></h2><ul class="check-list"><li><span class="check">&#10003;</span> [Item]</li></ul></div></div></div>
- DIAGNÓSTICO (lista de itens com estado): <ul class="diag-list"><li><span class="pill pill-bom">Bom</span><div class="diag-main"><h4>[Item]</h4><p>[Nota]</p></div></li></ul>. Pastilhas disponíveis: pill-bom, pill-melhorar, pill-inexistente, pill-na.
- PERFIL DA CLIENTE (escalas 1 a 5): <div class="scale-row"><span class="scale-label">[Escala]</span><span class="scale-dots"><i class="on"></i><i class="on"></i><i></i><i></i><i></i></span></div>
- CARTÕES: <div class="card-grid card-grid-3"><div class="card"><h4>[Título]</h4><p>[Texto]</p></div></div>
- PASSOS NUMERADOS: <div class="step-row"><div class="step-card"><div class="step-num">01</div><h4>[Título]</h4><p>[Texto]</p></div></div>
- BIG IDEA: <div class="bigidea"><div class="label">Big Idea do mês</div><h3>[Ideia]</h3><p>[Porquê esta ideia agora]</p></div>
- DÚVIDAS: <div class="q-grid"><div class="q-item">[Pergunta]</div></div>
- FASE DO PLANO: <div class="phase-title">[Fase 1 · Nome]</div><ul class="task-list"><li><span class="box"></span> [Tarefa] <span class="owner">Cliente</span></li></ul>
- PAINEL DE DESTAQUE: <div class="hero-panel"><h2>[Frase]</h2><p>[Texto]</p></div>
- FECHO: <div class="slide" id="slide-N"><div class="cta-bg"><div class="blob blob-1"></div><div class="blob blob-2"></div></div><div class="topbar"><div class="brand"><div class="icon">${INICIAL}</div> ${MARCA_TOPBAR}</div></div><div class="slide-body" style="justify-content:center"><div class="cover-content"><h2 class="section-title">[Frase de fecho]<span class="accent">.</span></h2><p class="text-body">[Encorajamento no teu tom]</p></div></div></div>

═══ (b) TAREFAS ═══
Entre 12 e 20 tarefas, agrupadas em exatamente 3 fases. Os nomes das fases têm de dizer alguma coisa, no formato "Fase N · Nome" (exemplos: "Fase 1 · Arrumar a casa", "Fase 2 · Pôr conteúdo a sair", "Fase 3 · Crescer"). Escolhe nomes que encaixem neste negócio.
Cada tarefa tem de ser acionável e verificável: dá para olhar e dizer "está feito" ou "não está".
BOM: "Trocar a foto de perfil por uma onde se veja a tua cara em primeiro plano".
MAU: "Melhorar o perfil".
owner="cliente" para o que a cliente tem de fazer, owner="gestora" para o que ficas tu a fazer.
due_offset_days: dias a contar de hoje. Fase 1 até 14 dias, Fase 2 entre 15 e 45, Fase 3 entre 46 e 90.

═══ (c) RESUMO ═══
2 frases para a galeria de planos, a dizer o que este plano faz por este negócio.`;

const TOOL = {
  name: "registar_plano",
  description: "Regista o documento do plano, as tarefas e o resumo.",
  input_schema: {
    type: "object",
    properties: {
      html: {
        type: "string",
        description:
          'Só a sequência de blocos <div class="slide">…</div>. Sem doctype, sem head, sem style, sem script.',
      },
      tasks: {
        type: "array",
        minItems: 12,
        maxItems: 20,
        items: {
          type: "object",
          properties: {
            phase: {
              type: "string",
              description: 'Nome da fase, formato "Fase N · Nome".',
            },
            title: {
              type: "string",
              description: "Tarefa acionável e verificável.",
            },
            description: {
              type: "string",
              description: "1 a 2 frases a explicar como fazer e porquê.",
            },
            owner: { type: "string", enum: ["cliente", "gestora"] },
            due_offset_days: {
              type: "integer",
              description: "Dias a contar de hoje.",
            },
          },
          required: [
            "phase",
            "title",
            "description",
            "owner",
            "due_offset_days",
          ],
        },
      },
      resumo: {
        type: "string",
        description: "2 frases para a galeria, PT-PT, sem travessões.",
      },
    },
    required: ["html", "tasks", "resumo"],
  },
};

// ── Montagem do documento ────────────────────────────────────────────────────

function extrairSlides(text: string): string {
  let t = (text || "").trim();
  const fence = t.match(/```(?:html)?\s*([\s\S]*?)```/);
  if (fence) t = fence[1].trim();
  const first = t.indexOf('<div class="slide"');
  const last = t.lastIndexOf("</div>");
  if (first === -1) return "";
  return t.slice(first, last === -1 ? undefined : last + 6).trim();
}

function montarHtml(slidesHtml: string, titulo: string): string {
  const safeTitle = titulo.replace(/[<>]/g, "").slice(0, 120) || "Plano";
  return `<!doctype html>
<html lang="pt">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Plano de Trabalho · ${safeTitle}</title>
<style>${PLANO_CSS}</style>
</head>
<body>
<div class="deck-counter">1 / N</div>
<div class="deck-progress"></div>
<div class="deck-hint">&larr; &rarr; navegar &middot; F tela cheia</div>
${slidesHtml}
<script>${DECK_JS}</script>
</body>
</html>`;
}

/** Data ISO (AAAA-MM-DD) de hoje mais N dias, à hora de Lisboa. */
function dataMais(dias: number): string {
  const hoje = new Date(
    new Date().toLocaleString("en-US", { timeZone: "Europe/Lisbon" }),
  );
  hoje.setDate(hoje.getDate() + dias);
  return hoje.toISOString().slice(0, 10);
}

// ── Handler ──────────────────────────────────────────────────────────────────

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const auth = await requireGestora(req, corsHeaders);
    if (!auth.ok) return auth.response;

    const ANTHROPIC_API_KEY = Deno.env.get("ANTHROPIC_API_KEY");
    if (!ANTHROPIC_API_KEY) {
      return json({ error: "ANTHROPIC_API_KEY não configurada." }, 500);
    }

    const body = (await req.json()) as { consultation_id?: string };
    if (!body.consultation_id) {
      return json({ error: "Falta o identificador da consultoria." }, 400);
    }

    const db = adminDb();

    // 1. Tudo o que a consultoria recolheu.
    const { data: cons, error: consErr } = await db
      .from("cons_consultations")
      .select("*")
      .eq("id", body.consultation_id)
      .maybeSingle();
    if (consErr) return json({ error: consErr.message }, 500);
    if (!cons) return json({ error: "Consultoria não encontrada." }, 404);

    const [{ data: itens }, { data: concorrentes }, { data: ideias }] =
      await Promise.all([
        db
          .from("cons_analysis_items")
          .select("item_key, section, rating, notes")
          .eq("consultation_id", cons.id),
        db
          .from("cons_competitors")
          .select("handle, name, content_notes, stories_notes")
          .eq("consultation_id", cons.id)
          .order("position"),
        db
          .from("cons_calendar_ideas")
          .select("kind, title, description")
          .eq("consultation_id", cons.id)
          .eq("selected", true)
          .order("position"),
      ]);

    // 2. Briefing para o modelo.
    const perfilCliente = (cons.client_profile || {}) as Record<
      string,
      unknown
    >;
    const escalas = ESCALAS.map((e) => {
      const v = perfilCliente[e.key];
      return typeof v === "number"
        ? `- ${e.label}: ${v} em 5 (1 = ${e.min}, 5 = ${e.max})`
        : `- ${e.label}: por preencher`;
    }).join("\n");

    const diagLinhas = (itens || []).map(
      (i) =>
        `- [${i.section}] ${LABEL_POR_KEY[i.item_key] || i.item_key}: ${i.rating || "por avaliar"}${i.notes ? ` · ${i.notes}` : ""}`,
    );
    const melhorias = (itens || [])
      .filter((i) =>
        (RATINGS_QUE_VIRAM_MELHORIA as string[]).includes(i.rating || ""),
      )
      .map(
        (i) =>
          `- ${LABEL_POR_KEY[i.item_key] || i.item_key} (${SECCAO_POR_KEY[i.item_key] || i.section}): ${i.rating}${i.notes ? ` · ${i.notes}` : ""}`,
      );

    const conc = (concorrentes || []).map(
      (c) =>
        `- @${c.handle}${c.name ? ` (${c.name})` : ""}\n  Conteúdo: ${c.content_notes || "sem notas"}\n  Stories: ${c.stories_notes || "sem notas"}`,
    );

    const porTipo = (kind: string) =>
      (ideias || [])
        .filter((i) => i.kind === kind)
        .map((i) => `- ${i.title}${i.description ? `: ${i.description}` : ""}`);

    const bigIdeas = porTipo("big_idea");
    const temas = porTipo("tema");
    const duvidas = porTipo("duvida");

    const user = [
      `NEGÓCIO: ${cons.business_name}`,
      cons.contact_name ? `PESSOA DE CONTACTO: ${cons.contact_name}` : "",
      cons.business_area ? `ÁREA DE NEGÓCIO: ${cons.business_area}` : "",
      cons.instagram ? `INSTAGRAM: @${cons.instagram}` : "",
      cons.website ? `SITE: ${cons.website}` : "",
      cons.target_audience
        ? `PÚBLICO QUE QUEREMOS ATINGIR:\n${cons.target_audience}`
        : "",
      cons.goals ? `OBJETIVO COM AS REDES SOCIAIS:\n${cons.goals}` : "",
      `PERFIL DA CLIENTE (escalas de 1 a 5, importam para saber o que lhe podes pedir):\n${escalas}${
        perfilCliente.notes ? `\nNotas: ${perfilCliente.notes}` : ""
      }`,
      cons.notes ? `NOTAS DA REUNIÃO:\n${cons.notes}` : "",
      diagLinhas.length
        ? `DIAGNÓSTICO DO PERFIL ATUAL:\n${diagLinhas.join("\n")}`
        : "",
      melhorias.length
        ? `PONTOS A MELHORAR (a base do que vamos mudar):\n${melhorias.join("\n")}`
        : "",
      conc.length ? `CONCORRENTES:\n${conc.join("\n")}` : "",
      bigIdeas.length ? `BIG IDEA ESCOLHIDA:\n${bigIdeas.join("\n")}` : "",
      temas.length ? `TEMAS ESCOLHIDOS:\n${temas.join("\n")}` : "",
      duvidas.length
        ? `DÚVIDAS DO PÚBLICO ESCOLHIDAS:\n${duvidas.join("\n")}`
        : "",
      "Gera agora o plano de trabalho: o documento em slides, as tarefas por fases e o resumo. Usa só o que está aqui em cima. Se alguma secção não tiver informação, salta o slide em vez de inventar.",
    ]
      .filter(Boolean)
      .join("\n\n");

    // 3. Geração.
    const ia = await callClaudeJson<{
      html: string;
      tasks: TaskIA[];
      resumo: string;
    }>(ANTHROPIC_API_KEY, {
      max_tokens: 20000,
      system: SYSTEM,
      user,
      tool: TOOL,
    });

    const slidesHtml = extrairSlides(ia.html);
    if (!slidesHtml) {
      return json(
        { error: "A IA não devolveu um documento válido. Tenta de novo." },
        502,
      );
    }
    const html = montarHtml(slidesHtml, cons.business_name);

    // 4. Nova versão do plano (nunca sobrepõe a anterior: o histórico fica).
    const { data: ultimo } = await db
      .from("cons_plans")
      .select("version")
      .eq("consultation_id", cons.id)
      .order("version", { ascending: false })
      .limit(1)
      .maybeSingle();

    const { data: plano, error: planErr } = await db
      .from("cons_plans")
      .insert({
        consultation_id: cons.id,
        version: (ultimo?.version ?? 0) + 1,
        resumo: (ia.resumo || "").trim() || null,
        html,
        estado: "rascunho",
        created_by: auth.userId?.length === 36 ? auth.userId : null,
      })
      .select("id, version")
      .single();
    if (planErr) return json({ error: planErr.message }, 500);

    // 5. Tarefas. O progresso da cliente é sagrado: as feitas ficam, só as
    //    pendentes são substituídas pelas do plano novo.
    const { error: delErr } = await db
      .from("cons_tasks")
      .delete()
      .eq("consultation_id", cons.id)
      .eq("done", false);
    if (delErr) return json({ error: delErr.message }, 500);

    const tasks = (ia.tasks || [])
      .filter((t) => (t.title || "").trim())
      .map((t, i) => ({
        consultation_id: cons.id,
        phase: (t.phase || "Fase 1").trim(),
        title: t.title.trim(),
        description: t.description?.trim() || null,
        owner: t.owner === "gestora" ? "gestora" : "cliente",
        due_date: dataMais(
          Number.isFinite(t.due_offset_days) ? t.due_offset_days : 14,
        ),
        position: i,
      }));

    if (tasks.length) {
      const { error: taskErr } = await db.from("cons_tasks").insert(tasks);
      if (taskErr) return json({ error: taskErr.message }, 500);
    }

    await db
      .from("cons_consultations")
      .update({ status: "plano_gerado" })
      .eq("id", cons.id);

    return json({
      ok: true,
      plan_id: plano.id,
      version: plano.version,
      resumo: ia.resumo,
      tasks_count: tasks.length,
    });
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});
