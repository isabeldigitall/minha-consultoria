// analisar-perfil
// Puxa o perfil público de Instagram pelo Apify e pede ao Claude uma avaliação
// item a item da checklist da consultoria (o mesmo mapa mental que a gestora
// preenche na reunião). Serve para chegar à reunião com a análise já rascunhada.
//
// tipo="cliente"     → grava em cons_analysis_items (source='ia')
// tipo="concorrente" → grava o bruto em cons_competitors.data + resumo
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

import { requireGestora } from "../_shared/require-auth.ts";
import { corsHeaders, json } from "../_shared/cors.ts";
import { adminDb } from "../_shared/db.ts";
import { callClaudeJson } from "../_shared/claude.ts";
import {
  checklistParaPrompt,
  ITEM_KEYS,
  RATINGS,
  SECTION_BY_KEY,
} from "../_shared/analise.ts";

type Post = {
  tipo?: string;
  legenda?: string;
  likes?: number;
  comentarios?: number;
  data?: string;
  url?: string;
};

type Perfil = {
  handle: string;
  nome?: string;
  bio?: string;
  foto?: string;
  link_externo?: string;
  seguidores?: number;
  seguindo?: number;
  posts_total?: number;
  verificado?: boolean;
  destaques?: string[];
  posts: Post[];
};

// rating vem do modelo como um dos RATINGS ou "sem_dados" (que grava NULL).
type ItemIA = { item_key: string; rating: string; notes: string };

// ── Apify ────────────────────────────────────────────────────────────────────

/** Limpa o que a gestora escrever no campo: @handle, URL completo ou só o nome. */
function normalizarHandle(input: string): string {
  return input
    .trim()
    .replace(/^https?:\/\/(www\.)?instagram\.com\//i, "")
    .replace(/^@/, "")
    .replace(/[/?#].*$/, "")
    .trim();
}

async function scrapeInstagram(token: string, handle: string): Promise<Perfil> {
  // Endpoint síncrono: a corrida acontece dentro do pedido. Damos 4 minutos ao
  // Apify e 5 ao fetch, porque quem está do outro lado é a gestora à espera.
  const url =
    `https://api.apify.com/v2/acts/apify~instagram-scraper/run-sync-get-dataset-items` +
    `?token=${encodeURIComponent(token)}&timeout=240&memory=2048`;

  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        directUrls: [`https://www.instagram.com/${handle}/`],
        resultsType: "details",
        resultsLimit: 30,
        addParentData: false,
      }),
      signal: AbortSignal.timeout(300_000),
    });
  } catch (_e) {
    throw new Error(
      "A recolha do perfil demorou demasiado tempo. Tenta outra vez daqui a pouco.",
    );
  }

  if (!res.ok) {
    const txt = await res.text();
    throw new Error(
      `Não foi possível ler o Instagram (Apify ${res.status}): ${txt.slice(0, 200)}`,
    );
  }

  const items = (await res.json()) as Record<string, unknown>[];
  const p = Array.isArray(items) ? items[0] : null;

  if (!p || p.error) {
    throw new Error(
      `Não encontrei o perfil @${handle}. Confirma o nome de utilizador.`,
    );
  }
  if (p.private === true) {
    throw new Error(
      `O perfil @${handle} é privado, por isso não consigo analisá-lo automaticamente. Faz a análise na reunião com o ecrã partilhado.`,
    );
  }

  const raw = (p.latestPosts as Record<string, unknown>[] | undefined) || [];
  const posts: Post[] = raw.slice(0, 30).map((x) => ({
    tipo: (x.type as string) || (x.productType as string) || undefined,
    legenda: ((x.caption as string) || "").slice(0, 600),
    likes: (x.likesCount as number) ?? undefined,
    comentarios: (x.commentsCount as number) ?? undefined,
    data: (x.timestamp as string) || undefined,
    url: (x.url as string) || undefined,
  }));

  return {
    handle: (p.username as string) || handle,
    nome: (p.fullName as string) || undefined,
    bio: (p.biography as string) || undefined,
    foto:
      (p.profilePicUrlHD as string) || (p.profilePicUrl as string) || undefined,
    link_externo: (p.externalUrl as string) || undefined,
    seguidores: (p.followersCount as number) ?? undefined,
    seguindo: (p.followsCount as number) ?? undefined,
    posts_total: (p.postsCount as number) ?? undefined,
    verificado: (p.verified as boolean) ?? undefined,
    // O actor nem sempre traz os destaques. Se não vierem, fica undefined e a
    // IA é instruída a devolver rating null nesses itens.
    destaques: Array.isArray(p.highlights)
      ? (p.highlights as Record<string, unknown>[])
          .map((h) => (h.title as string) || "")
          .filter(Boolean)
      : undefined,
    posts,
  };
}

// ── Prompt ───────────────────────────────────────────────────────────────────

// A identidade da gestora entra no prompt a partir dos secrets da função
// (supabase secrets set GESTORA_NOME=... GESTORA_INSTAGRAM=...).
const GESTORA_NOME = Deno.env.get("GESTORA_NOME") || "a tua Gestora de Redes Sociais";
const GESTORA_IG = Deno.env.get("GESTORA_INSTAGRAM") || "";
const GESTORA = GESTORA_IG ? `${GESTORA_NOME} (@${GESTORA_IG})` : GESTORA_NOME;

const SYSTEM = `És a analista de perfis de Instagram de ${GESTORA}, Gestora de Redes Sociais em Portugal.

Recebes os dados públicos de um perfil e avalias, item a item, a checklist de diagnóstico usada nas consultorias.

REGRAS OBRIGATÓRIAS:
- Escreve em português de Portugal. Moeda € quando aplicável.
- NUNCA uses travessões (—). Usa vírgulas, dois pontos ou parênteses.
- NUNCA inventes. Só podes afirmar o que os dados mostram.
- Se os dados não chegarem para avaliar um item (exemplo: os destaques não vieram na recolha, ou não dá para ver a identidade visual só pelas legendas), devolve rating null e uma nota curta a dizer que é preciso confirmar na reunião.
- Cada nota tem 1 frase, concreta e acionável. Nada de generalidades como "podia melhorar".
- Não uses emojis.

ESCALA DE RATING:
- "bom": está feito e está bem feito.
- "melhorar": existe mas não cumpre o critério.
- "inexistente": simplesmente não existe.
- "na": não se aplica a este tipo de negócio.
- "sem_dados": os dados recolhidos não permitem avaliar, fica para confirmar na reunião.`;

const TOOL = {
  name: "registar_analise",
  description: "Regista a avaliação de cada item da checklist de diagnóstico.",
  input_schema: {
    type: "object",
    properties: {
      resumo: {
        type: "string",
        description:
          "2 a 3 frases sobre o estado geral do perfil, em português de Portugal, sem travessões.",
      },
      items: {
        type: "array",
        description: "Uma entrada por item da checklist, todos os itens.",
        items: {
          type: "object",
          properties: {
            item_key: { type: "string", enum: ITEM_KEYS },
            rating: {
              type: "string",
              // "sem_dados" é o nosso null: vira rating NULL na base de dados.
              enum: [...RATINGS, "sem_dados"],
              description:
                'Usa "sem_dados" quando a recolha não permite avaliar o item.',
            },
            notes: {
              type: "string",
              description: "1 frase concreta e útil, PT-PT, sem travessões.",
            },
          },
          required: ["item_key", "rating", "notes"],
        },
      },
    },
    required: ["resumo", "items"],
  },
};

function buildUser(perfil: Perfil, contexto: string): string {
  const posts = perfil.posts
    .map(
      (p, i) =>
        `${i + 1}. [${p.tipo || "?"}] ${p.data || "sem data"} · ${p.likes ?? "?"} likes · ${p.comentarios ?? "?"} comentários\n   "${(p.legenda || "(sem legenda)").replace(/\s+/g, " ")}"`,
    )
    .join("\n");

  return `${contexto}

PERFIL: @${perfil.handle}
Nome no perfil: ${perfil.nome || "(vazio)"}
Biografia: ${perfil.bio || "(vazia)"}
Link externo: ${perfil.link_externo || "(nenhum)"}
Foto de perfil: ${perfil.foto ? "existe (não consegues ver a imagem, avalia só o que for dedutível)" : "não encontrada"}
Seguidores: ${perfil.seguidores ?? "?"} · A seguir: ${perfil.seguindo ?? "?"} · Publicações: ${perfil.posts_total ?? "?"}
Destaques: ${perfil.destaques?.length ? perfil.destaques.join(", ") : "não vieram na recolha"}

ÚLTIMAS PUBLICAÇÕES (${perfil.posts.length}):
${posts || "(nenhuma publicação recolhida)"}

CHECKLIST A AVALIAR (usa exatamente estas chaves, todas, sem omitir nenhuma):
${checklistParaPrompt()}

Nota importante: não consegues ver imagens, só metadados e texto. Para a foto de perfil e a identidade visual, se não houver forma honesta de avaliar, devolve rating null e diz que é para confirmar na reunião.`;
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
    const APIFY_TOKEN = Deno.env.get("APIFY_TOKEN");
    if (!APIFY_TOKEN) {
      return json({ error: "APIFY_TOKEN não configurado." }, 500);
    }

    const body = (await req.json()) as {
      consultation_id?: string;
      instagram?: string;
      tipo?: string;
      competitor_id?: string;
    };

    if (!body.consultation_id) {
      return json({ error: "Falta o identificador da consultoria." }, 400);
    }
    const handle = normalizarHandle(body.instagram || "");
    if (!handle) {
      return json({ error: "Falta o nome de utilizador do Instagram." }, 400);
    }
    const tipo = body.tipo === "concorrente" ? "concorrente" : "cliente";

    const db = adminDb();

    // A consultoria dá contexto ao modelo (área de negócio, público, objetivo).
    const { data: cons, error: consErr } = await db
      .from("cons_consultations")
      .select("id, business_name, business_area, target_audience, goals")
      .eq("id", body.consultation_id)
      .maybeSingle();
    if (consErr) return json({ error: consErr.message }, 500);
    if (!cons) return json({ error: "Consultoria não encontrada." }, 404);

    const perfil = await scrapeInstagram(APIFY_TOKEN, handle);

    const contexto = [
      tipo === "cliente"
        ? `Estás a analisar o perfil do próprio negócio: ${cons.business_name}.`
        : `Estás a analisar um CONCORRENTE do negócio ${cons.business_name}. Avalia o perfil do concorrente na mesma checklist, para servir de comparação.`,
      cons.business_area ? `Área de negócio: ${cons.business_area}` : "",
      cons.target_audience ? `Público-alvo: ${cons.target_audience}` : "",
      cons.goals ? `Objetivo com as redes sociais: ${cons.goals}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    const ia = await callClaudeJson<{ resumo: string; items: ItemIA[] }>(
      ANTHROPIC_API_KEY,
      {
        max_tokens: 8000,
        system: SYSTEM,
        user: buildUser(perfil, contexto),
        tool: TOOL,
      },
    );

    // Só aceitamos chaves conhecidas: o modelo não inventa itens novos.
    const items = (ia.items || []).filter((i) =>
      ITEM_KEYS.includes(i.item_key),
    );

    if (tipo === "cliente") {
      // Edições manuais são sagradas: o que a gestora já classificou fica como está.
      const { data: manuais } = await db
        .from("cons_analysis_items")
        .select("item_key")
        .eq("consultation_id", cons.id)
        .eq("source", "manual");
      const bloqueadas = new Set((manuais || []).map((m) => m.item_key));

      const rows = items
        .filter((i) => !bloqueadas.has(i.item_key))
        .map((i) => ({
          consultation_id: cons.id,
          section: SECTION_BY_KEY[i.item_key],
          item_key: i.item_key,
          // "sem_dados" (ou lixo) grava NULL: fica por confirmar na reunião.
          rating: (RATINGS as string[]).includes(i.rating) ? i.rating : null,
          notes: i.notes || null,
          source: "ia",
          updated_at: new Date().toISOString(),
        }));

      if (rows.length) {
        const { error } = await db
          .from("cons_analysis_items")
          .upsert(rows, { onConflict: "consultation_id,item_key" });
        if (error) return json({ error: error.message }, 500);
      }

      // A consultoria passa a "analisada" (sem recuar quem já foi mais longe).
      await db
        .from("cons_consultations")
        .update({ status: "analisada" })
        .eq("id", cons.id)
        .eq("status", "rascunho");

      return json({
        ok: true,
        items: rows,
        ignorados_por_edicao_manual: [...bloqueadas],
        perfil,
        resumo: ia.resumo,
      });
    }

    // Concorrente: guardamos o bruto e o resumo. Se não vier competitor_id,
    // criamos a linha (a gestora pode ter escrito o handle e carregado logo).
    const payload = {
      consultation_id: cons.id,
      handle: perfil.handle,
      name: perfil.nome || null,
      content_notes: [
        ia.resumo,
        ...items.map((i) => `${i.item_key}: ${i.notes}`),
      ]
        .filter(Boolean)
        .join("\n"),
      data: { perfil, analise: items },
    };

    let competitorId = body.competitor_id || null;
    if (competitorId) {
      const { error } = await db
        .from("cons_competitors")
        .update(payload)
        .eq("id", competitorId)
        .eq("consultation_id", cons.id);
      if (error) return json({ error: error.message }, 500);
    } else {
      // position sequencial: a seguir ao último concorrente desta consultoria.
      const { data: ultimo } = await db
        .from("cons_competitors")
        .select("position")
        .eq("consultation_id", cons.id)
        .order("position", { ascending: false })
        .limit(1)
        .maybeSingle();
      const { data: novo, error } = await db
        .from("cons_competitors")
        .insert({ ...payload, position: (ultimo?.position ?? -1) + 1 })
        .select("id")
        .single();
      if (error) return json({ error: error.message }, 500);
      competitorId = novo.id;
    }

    return json({
      ok: true,
      competitor_id: competitorId,
      items,
      perfil,
      resumo: ia.resumo,
    });
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});
