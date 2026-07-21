// sugerir-temas
// A partir do diagnóstico da consultoria, propõe a Big Idea do mês, os temas
// que a articulam e as dúvidas frequentes do público do cliente (as perguntas
// do cliente do cliente). A gestora depois escolhe as que vão para o plano.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

import { requireGestora } from "../_shared/require-auth.ts";
import { corsHeaders, json } from "../_shared/cors.ts";
import { adminDb } from "../_shared/db.ts";
import { callClaudeJson } from "../_shared/claude.ts";
import { ANALISE_ITENS } from "../_shared/analise.ts";

const LABEL_POR_KEY: Record<string, string> = Object.fromEntries(
  ANALISE_ITENS.map((i) => [i.key, i.label]),
);

type Ideia = { title: string; description: string };

// A identidade da gestora entra no prompt a partir dos secrets da função
// (supabase secrets set GESTORA_NOME=... GESTORA_INSTAGRAM=...).
const GESTORA_NOME = Deno.env.get("GESTORA_NOME") || "a tua Gestora de Redes Sociais";
const GESTORA_IG = Deno.env.get("GESTORA_INSTAGRAM") || "";
const GESTORA = GESTORA_IG ? `${GESTORA_NOME} (@${GESTORA_IG})` : GESTORA_NOME;

const SYSTEM = `És a estratega de conteúdo de ${GESTORA}, Gestora de Redes Sociais em Portugal, a preparar o plano de conteúdo de um cliente.

REGRAS OBRIGATÓRIAS:
- Escreve em português de Portugal. Moeda € quando aplicável.
- NUNCA uses travessões (—). Usa vírgulas, dois pontos ou parênteses.
- Tudo tem de ser concreto ao negócio que te é descrito. Nada de sugestões genéricas que servem a qualquer marca.
- NUNCA inventes factos sobre o negócio (preços, prémios, números). Sugere temas, não afirmações.
- Sem emojis. Sem hashtags.

O QUE PRODUZES:
1. BIG IDEA do mês: o fio condutor que arruma o conteúdo todo. Uma ideia, não um slogan vazio. A descrição explica porque é esta a ideia certa para este negócio agora.
2. 6 TEMAS que articulam a Big Idea, cada um com um ângulo diferente (educar, bastidores, prova social, objeções, venda, comunidade). A descrição diz o que mostrar e em que formato faz sentido.
3. 8 DÚVIDAS frequentes do público-alvo do cliente. Atenção: são as perguntas que os CLIENTES DO CLIENTE fazem antes de comprar, não perguntas sobre redes sociais. Escreve-as como a pessoa as diria. A descrição diz como responder em conteúdo.`;

const TOOL = {
  name: "registar_ideias",
  description: "Regista a Big Idea, os temas e as dúvidas do público.",
  input_schema: {
    type: "object",
    properties: {
      big_idea: {
        type: "object",
        properties: {
          title: {
            type: "string",
            description: "A Big Idea, em poucas palavras.",
          },
          description: {
            type: "string",
            description: "2 a 3 frases a explicar a ideia e porquê agora.",
          },
        },
        required: ["title", "description"],
      },
      temas: {
        type: "array",
        minItems: 6,
        maxItems: 6,
        items: {
          type: "object",
          properties: {
            title: { type: "string" },
            description: {
              type: "string",
              description: "O que mostrar e em que formato.",
            },
          },
          required: ["title", "description"],
        },
      },
      duvidas: {
        type: "array",
        minItems: 8,
        maxItems: 8,
        items: {
          type: "object",
          properties: {
            title: {
              type: "string",
              description: "A pergunta tal como o público a faria.",
            },
            description: {
              type: "string",
              description: "Como responder em conteúdo.",
            },
          },
          required: ["title", "description"],
        },
      },
    },
    required: ["big_idea", "temas", "duvidas"],
  },
};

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

    const { data: cons, error: consErr } = await db
      .from("cons_consultations")
      .select(
        "id, business_name, business_area, target_audience, goals, instagram, notes, client_profile",
      )
      .eq("id", body.consultation_id)
      .maybeSingle();
    if (consErr) return json({ error: consErr.message }, 500);
    if (!cons) return json({ error: "Consultoria não encontrada." }, 404);

    const { data: itens } = await db
      .from("cons_analysis_items")
      .select("item_key, rating, notes")
      .eq("consultation_id", cons.id);

    const { data: concorrentes } = await db
      .from("cons_competitors")
      .select("handle, name, content_notes, stories_notes")
      .eq("consultation_id", cons.id)
      .order("position");

    const diagnostico = (itens || [])
      .map(
        (i) =>
          `- ${LABEL_POR_KEY[i.item_key] || i.item_key}: ${i.rating || "por avaliar"}${i.notes ? ` · ${i.notes}` : ""}`,
      )
      .join("\n");

    const conc = (concorrentes || [])
      .map(
        (c) =>
          `- @${c.handle}${c.name ? ` (${c.name})` : ""}\n  Conteúdo: ${c.content_notes || "sem notas"}\n  Stories: ${c.stories_notes || "sem notas"}`,
      )
      .join("\n");

    const user = [
      `NEGÓCIO: ${cons.business_name}`,
      cons.business_area ? `ÁREA DE NEGÓCIO: ${cons.business_area}` : "",
      cons.instagram ? `INSTAGRAM: @${cons.instagram}` : "",
      cons.target_audience
        ? `PÚBLICO QUE O CLIENTE QUER ATINGIR:\n${cons.target_audience}`
        : "",
      cons.goals ? `OBJETIVO COM AS REDES SOCIAIS:\n${cons.goals}` : "",
      cons.notes ? `NOTAS DA REUNIÃO:\n${cons.notes}` : "",
      diagnostico ? `DIAGNÓSTICO DO PERFIL ATUAL:\n${diagnostico}` : "",
      conc ? `CONCORRENTES ANALISADOS:\n${conc}` : "",
      "Propõe agora a Big Idea do mês, 6 temas e 8 dúvidas do público, tudo ancorado neste negócio em concreto.",
    ]
      .filter(Boolean)
      .join("\n\n");

    const ia = await callClaudeJson<{
      big_idea: Ideia;
      temas: Ideia[];
      duvidas: Ideia[];
    }>(ANTHROPIC_API_KEY, {
      max_tokens: 6000,
      system: SYSTEM,
      user,
      tool: TOOL,
    });

    // Limpeza cirúrgica: sai só o que a IA propôs antes e ninguém escolheu.
    // As ideias manuais e as já selecionadas ficam, as edições são sagradas.
    const { error: delErr } = await db
      .from("cons_calendar_ideas")
      .delete()
      .eq("consultation_id", cons.id)
      .eq("source", "ia")
      .eq("selected", false);
    if (delErr) return json({ error: delErr.message }, 500);

    let pos = 0;
    const rows = [
      { kind: "big_idea", ...ia.big_idea },
      ...(ia.temas || []).map((t) => ({ kind: "tema", ...t })),
      ...(ia.duvidas || []).map((d) => ({ kind: "duvida", ...d })),
    ]
      .filter((r) => (r.title || "").trim())
      .map((r) => ({
        consultation_id: cons.id,
        kind: r.kind,
        title: r.title.trim(),
        description: r.description?.trim() || null,
        selected: false,
        source: "ia",
        position: pos++,
      }));

    const { data: inseridas, error: insErr } = await db
      .from("cons_calendar_ideas")
      .insert(rows)
      .select("id, kind, title, description, selected, position");
    if (insErr) return json({ error: insErr.message }, 500);

    return json({ ok: true, ideias: inseridas });
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});
