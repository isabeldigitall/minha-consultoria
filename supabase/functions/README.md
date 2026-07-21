# Edge Functions · Ferramenta de Consultoria

Correm no Supabase do CRM (projeto `mswlrjbewqxfuiqblduh`), sobre as tabelas `cons_*`
criadas em `supabase/migrations/20260720120000_consultoria_schema.sql`.

**Todas nascem com autenticação.** Cada função começa por `requireGestora(req, corsHeaders)`.
Só depois de validar o papel é que se usa a `service_role` para escrever na base de dados.

## Funções

### `analisar-perfil`

Pré-análise de um perfil de Instagram antes ou durante a reunião.

```jsonc
// Input
{
  "consultation_id": "uuid",
  "instagram": "handle", // aceita @handle ou o URL completo
  "tipo": "cliente", // "cliente" | "concorrente"
  "competitor_id": "uuid", // opcional, só para tipo="concorrente"
}
```

1. Recolhe o perfil público pelo Apify (actor `apify/instagram-scraper`, endpoint síncrono
   `run-sync-get-dataset-items`, até 30 publicações). Perfil privado ou inexistente devolve
   erro explicado em português.
2. O Claude avalia cada item da checklist (as chaves de `src/lib/analiseSchema.ts`) com
   `rating` e uma nota de uma frase. Quando os dados não permitem avaliar, devolve `sem_dados`,
   que fica gravado como `rating NULL` para confirmar na reunião.
3. `tipo="cliente"`: upsert em `cons_analysis_items` com `source='ia'`, **sem tocar** nos itens
   que já têm `source='manual'`. `tipo="concorrente"`: grava o bruto em `cons_competitors.data`
   e o resumo em `content_notes`.

Devolve `{ ok, items, perfil, resumo }`.

### `sugerir-temas`

```jsonc
{ "consultation_id": "uuid" }
```

Lê a consultoria, o diagnóstico e os concorrentes e propõe 1 Big Idea do mês, 6 temas que a
articulam e 8 dúvidas frequentes do público do cliente (as perguntas do cliente do cliente).
Insere em `cons_calendar_ideas` com `source='ia'`, `selected=false` e `position` sequencial.

Antes de inserir, apaga só as anteriores com `source='ia' AND selected=false`. As ideias manuais
e as já selecionadas ficam intactas.

Devolve `{ ok, ideias }`.

### `gerar-plano`

```jsonc
{ "consultation_id": "uuid" }
```

Lê tudo (negócio, público, objetivo, as 3 escalas do perfil da cliente, `cons_analysis_items`,
`cons_competitors` e as `cons_calendar_ideas` com `selected=true`) e produz numa só resposta:

- **html**: documento autocontido em slides com a identidade visual da gestora. O CSS vive em
  `_shared/brand.ts`, o modelo só escolhe classes.
- **tasks**: 12 a 20 tarefas acionáveis em 3 fases, com `owner` cliente/gestora e prazo.
- **resumo**: 2 frases para a galeria.

Grava uma linha nova em `cons_plans` (`version = max(version)+1`, `estado='rascunho'`), insere as
tarefas em `cons_tasks` com `due_date = hoje + due_offset_days` e põe a consultoria em
`status='plano_gerado'`.

Ao regravar as tarefas apaga só as que ainda não estão `done`: o progresso da cliente é sagrado.

Devolve `{ ok, plan_id, version, resumo, tasks_count }`.

## Helpers partilhados (`_shared/`)

| Ficheiro          | O que faz                                                            |
| ----------------- | -------------------------------------------------------------------- |
| `require-auth.ts` | `requireGestora` (JWT + `cons_is_gestora`) |
| `cors.ts`         | `corsHeaders` e `json()`                                             |
| `db.ts`           | `adminDb()`, cliente Supabase com `service_role`                     |
| `claude.ts`       | `callClaude` (texto) e `callClaudeJson` (tool use, JSON validado)    |
| `analise.ts`      | Espelho de `src/lib/analiseSchema.ts` do lado do servidor            |
| `brand.ts`        | CSS e JS da marca para o documento do plano                          |

> `_shared/analise.ts` tem de ficar em sincronia com `src/lib/analiseSchema.ts`.
> Se acrescentares um item à checklist, acrescenta nos dois sítios.

## Variáveis de ambiente

| Variável                    | Para quê                                               |
| --------------------------- | ------------------------------------------------------ |
| `ANTHROPIC_API_KEY`         | Claude (modelo `claude-sonnet-4-5`)                    |
| `APIFY_TOKEN`               | Recolha do Instagram (só `analisar-perfil`)            |
| `SUPABASE_URL`              | Injetada pelo Supabase                                 |
| `SUPABASE_ANON_KEY`         | Injetada pelo Supabase, validação do JWT               |
| `SUPABASE_SERVICE_ROLE_KEY` | Injetada pelo Supabase, escrita na base de dados       |
| `CRON_SECRET`               | Opcional, permite chamadas de cron via `x-cron-secret` |

Definir os segredos:

```bash
supabase secrets set ANTHROPIC_API_KEY=sk-ant-... APIFY_TOKEN=apify_api_... --project-ref mswlrjbewqxfuiqblduh
```

## Deploy

```bash
cd ~/consultoria-app

supabase functions deploy analisar-perfil --project-ref mswlrjbewqxfuiqblduh
supabase functions deploy sugerir-temas   --project-ref mswlrjbewqxfuiqblduh
supabase functions deploy gerar-plano     --project-ref mswlrjbewqxfuiqblduh
```

`analisar-perfil` pode demorar alguns minutos (o Apify corre de forma síncrona), por isso o
frontend deve mostrar estado de espera e não impor um timeout curto.
