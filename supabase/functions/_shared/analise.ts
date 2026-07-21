// Espelho de src/lib/analiseSchema.ts, do lado do servidor.
// As edge functions não têm acesso ao bundle do frontend, por isso as chaves e
// as dicas vivem aqui também. Manter as duas listas em sincronia.

export type Rating = "bom" | "melhorar" | "inexistente" | "na";

export const RATINGS: Rating[] = ["bom", "melhorar", "inexistente", "na"];

export type ItemDef = {
  key: string;
  section: string;
  label: string;
  dica: string;
};

export const ANALISE_ITENS: ItemDef[] = [
  // Perfil
  {
    key: "foto_perfil",
    section: "perfil",
    label: "Foto de perfil",
    dica: "Reconhece-se em pequeno? É a cara do negócio ou um logótipo ilegível?",
  },
  {
    key: "nome_pesquisa",
    section: "perfil",
    label: "Nome e pesquisa",
    dica: "O campo do nome tem a palavra pelo que as pessoas procuram o negócio?",
  },
  // Biografia
  {
    key: "bio_descricao",
    section: "biografia",
    label: "Descrição do negócio",
    dica: "Em 3 segundos percebe-se o que faz, para quem e onde?",
  },
  {
    key: "bio_cta",
    section: "biografia",
    label: "Chamada para ação",
    dica: "Há um convite claro? Marcar, comprar, enviar mensagem?",
  },
  {
    key: "bio_contactos",
    section: "biografia",
    label: "Contactos atualizados",
    dica: "Link, telefone e morada certos e a funcionar?",
  },
  // Destaques
  {
    key: "dest_quem_sou",
    section: "destaques",
    label: "Quem eu sou",
    dica: "Apresentação da pessoa por detrás do negócio.",
  },
  {
    key: "dest_prova_social",
    section: "destaques",
    label: "Prova social",
    dica: "Testemunhos, resultados, antes e depois.",
  },
  {
    key: "dest_faq",
    section: "destaques",
    label: "Perguntas frequentes",
    dica: "As dúvidas que chegam sempre à mensagem privada.",
  },
  {
    key: "dest_servicos",
    section: "destaques",
    label: "Serviços",
    dica: "O que vende, com preços ou com convite a perguntar.",
  },
  {
    key: "dest_contactos",
    section: "destaques",
    label: "Contactos",
    dica: "Como falar, horários e onde encontrar.",
  },
  // Feed
  {
    key: "feed_organizacao",
    section: "feed",
    label: "Organização",
    dica: "Vista de conjunto: faz sentido ou é uma manta de retalhos?",
  },
  {
    key: "feed_consistencia",
    section: "feed",
    label: "Consistência",
    dica: "Publica com regularidade ou desaparece semanas?",
  },
  {
    key: "feed_natureza",
    section: "feed",
    label: "Natureza do conteúdo",
    dica: "Equilíbrio entre educativo, institucional, venda e bastidores.",
  },
  {
    key: "feed_identidade",
    section: "feed",
    label: "Identidade visual",
    dica: "Cores, tipos de letra e estilo reconhecíveis.",
  },
  {
    key: "feed_legendas",
    section: "feed",
    label: "Legendas",
    dica: "Escrita, ganchos e convites à ação.",
  },
  {
    key: "feed_formato",
    section: "feed",
    label: "Formato de conteúdo",
    dica: "Usa reels, carrosséis e stories ou está preso a um só formato?",
  },
];

export const ITEM_KEYS = ANALISE_ITENS.map((i) => i.key);

export const SECTION_BY_KEY: Record<string, string> = Object.fromEntries(
  ANALISE_ITENS.map((i) => [i.key, i.section]),
);

/** Bloco de texto com a checklist, para meter no prompt. */
export function checklistParaPrompt(): string {
  return ANALISE_ITENS.map(
    (i) => `- ${i.key} (${i.section} · ${i.label}): ${i.dica}`,
  ).join("\n");
}

/** Os ratings que, no mapa mental, viram melhoria no plano. */
export const RATINGS_QUE_VIRAM_MELHORIA: Rating[] = ["melhorar", "inexistente"];
