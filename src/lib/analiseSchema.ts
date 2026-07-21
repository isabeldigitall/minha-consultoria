// A análise do perfil existente, tal como está no mapa mental da consultoria.
// Cada item é um clique durante a reunião. A ordem aqui é a ordem no ecrã.

export type Rating = "bom" | "melhorar" | "inexistente" | "na";

export const RATINGS: {
  value: Rating;
  label: string;
  short: string;
  cor: string;
}[] = [
  { value: "bom", label: "Está bom", short: "Bom", cor: "bg-emerald-500" },
  {
    value: "melhorar",
    label: "A melhorar",
    short: "Melhorar",
    cor: "bg-amber-500",
  },
  {
    value: "inexistente",
    label: "Não existe",
    short: "Não existe",
    cor: "bg-rose-500",
  },
  { value: "na", label: "Não se aplica", short: "N/A", cor: "bg-slate-400" },
];

export type AnaliseItem = {
  key: string;
  label: string;
  /** Ajuda que aparece por baixo, para não teres de decorar critérios. */
  dica: string;
};

export type AnaliseSeccao = {
  key: string;
  titulo: string;
  descricao: string;
  itens: AnaliseItem[];
};

export const ANALISE_SECCOES: AnaliseSeccao[] = [
  {
    key: "perfil",
    titulo: "Perfil",
    descricao: "A primeira impressão de quem chega ao Instagram.",
    itens: [
      {
        key: "foto_perfil",
        label: "Foto de perfil",
        dica: "Reconhece-se em pequeno? É a cara do negócio ou um logótipo ilegível?",
      },
      {
        key: "nome_pesquisa",
        label: "Nome e pesquisa",
        dica: "O campo do nome tem a palavra pelo que as pessoas procuram o negócio?",
      },
    ],
  },
  {
    key: "biografia",
    titulo: "Biografia",
    descricao: "Diz o que é o negócio e o que fazer a seguir.",
    itens: [
      {
        key: "bio_descricao",
        label: "Descrição do negócio",
        dica: "Em 3 segundos percebe-se o que faz, para quem e onde?",
      },
      {
        key: "bio_cta",
        label: "Chamada para ação",
        dica: "Há um convite claro? Marcar, comprar, enviar mensagem?",
      },
      {
        key: "bio_contactos",
        label: "Contactos atualizados",
        dica: "Link, telefone e morada certos e a funcionar?",
      },
    ],
  },
  {
    key: "destaques",
    titulo: "Destaques",
    descricao: "As respostas que o cliente dá antes de perguntarem.",
    itens: [
      {
        key: "dest_quem_sou",
        label: "Quem eu sou",
        dica: "Apresentação da pessoa por detrás do negócio.",
      },
      {
        key: "dest_prova_social",
        label: "Prova social",
        dica: "Testemunhos, resultados, antes e depois.",
      },
      {
        key: "dest_faq",
        label: "Perguntas frequentes",
        dica: "As dúvidas que chegam sempre à mensagem privada.",
      },
      {
        key: "dest_servicos",
        label: "Serviços",
        dica: "O que vende, com preços ou com convite a perguntar.",
      },
      {
        key: "dest_contactos",
        label: "Contactos",
        dica: "Como falar, horários e onde encontrar.",
      },
    ],
  },
  {
    key: "feed",
    titulo: "Feed",
    descricao: "O corpo do perfil e o que ele comunica no conjunto.",
    itens: [
      {
        key: "feed_organizacao",
        label: "Organização",
        dica: "Vista de conjunto: faz sentido ou é uma manta de retalhos?",
      },
      {
        key: "feed_consistencia",
        label: "Consistência",
        dica: "Publica com regularidade ou desaparece semanas?",
      },
      {
        key: "feed_natureza",
        label: "Natureza do conteúdo",
        dica: "Equilíbrio entre educativo, institucional, venda e bastidores.",
      },
      {
        key: "feed_identidade",
        label: "Identidade visual",
        dica: "Cores, tipos de letra e estilo reconhecíveis.",
      },
      {
        key: "feed_legendas",
        label: "Legendas",
        dica: "Escrita, ganchos e convites à ação.",
      },
      {
        key: "feed_formato",
        label: "Formato de conteúdo",
        dica: "Usa reels, carrosséis e stories ou está preso a um só formato?",
      },
    ],
  },
];

/** Todos os itens em lista simples (útil para pré-preencher e para o plano). */
export const ANALISE_ITENS = ANALISE_SECCOES.flatMap((s) =>
  s.itens.map((i) => ({ ...i, section: s.key, sectionTitulo: s.titulo })),
);

export const ANALISE_ITEM_POR_KEY = Object.fromEntries(
  ANALISE_ITENS.map((i) => [i.key, i]),
);

/** As melhorias do mapa mental são, por definição, o que ficou por melhorar. */
export const RATINGS_QUE_VIRAM_MELHORIA: Rating[] = ["melhorar", "inexistente"];

// Perfil do cliente (mapa mental: saber se está à vontade e o nível de consciência digital)
export const PERFIL_CLIENTE_ESCALAS = [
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
] as const;

export type PerfilClienteKey = (typeof PERFIL_CLIENTE_ESCALAS)[number]["key"];
