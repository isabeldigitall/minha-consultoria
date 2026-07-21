# Minha Consultoria

A tua ferramenta de consultorias de redes sociais, construída com o Claude
Code: acompanha uma consultoria do início ao fim, recolhe o diagnóstico
durante a reunião, gera o plano de trabalho com IA e entrega à cliente uma
lista de tarefas que ela marca como feitas.

Esta é a base construída na aula da Academia (20/07/2026). A ideia é instalares
a tua, veres como funciona por dentro e depois evoluíres com o teu Claude Code,
à tua maneira.

> A instalação passo a passo é guiada pela skill **consultoria-mentoradas** no
> teu Claude Code. Instala a skill e diz-lhe "quero criar a minha app de
> consultorias".

## Como se usa numa consultoria

1. **Antes da reunião.** Cria a consultoria, mete o Instagram do cliente e
   carrega em _Pré-analisar com IA_. O Apify lê o perfil público e o Claude
   preenche uma primeira avaliação dos 16 pontos. Entras na reunião com a
   análise feita.
2. **Durante a reunião.** Percorres os separadores pela ordem do mapa mental:
   negócio, análise do perfil, melhorias, concorrentes, calendário e perfil do
   cliente. A análise faz-se em cliques, não a escrever. Grava sozinho.
3. **No fim.** Carregas em _Gerar plano_. Sai o documento com a identidade
   visual e 12 a 20 tarefas por fases, divididas entre a cliente e ti.
4. **Entregar.** Marcas o plano como entregue e crias o convite. A cliente
   recebe o link, escolhe uma palavra-passe e passa a ver as tarefas dela.
5. **Acompanhar.** Quando ela marca uma tarefa, a tarefa fica assinalada como
   _por rever_ até tu a analisares.

## Arquitetura

- **Frontend:** Vite + React 18 + TypeScript + Tailwind. Build estático (podes
  correr localmente ou servir por nginx na tua VPS).
- **Base de dados:** o TEU projeto Supabase, tabelas com prefixo `cons_`.
  O schema completo está em `supabase/schema.sql` (corre uma vez no SQL Editor).
- **IA:** três edge functions, todas com `requireGestora(...)`:
  - `analisar-perfil` — Apify lê o Instagram, o Claude avalia os 16 pontos
  - `sugerir-temas` — Big Idea, temas complementares e dúvidas do público
  - `gerar-plano` — o documento HTML mais as tarefas

As edge functions precisam dos secrets `ANTHROPIC_API_KEY` e `APIFY_TOKEN`
(e, se quiseres personalizar a voz dos textos, `GESTORA_NOME` e
`GESTORA_INSTAGRAM`).

## Permissões

- **Gestora** (tu — quem está na tabela `cons_gestoras`) gere tudo.
- **Cliente** só vê a consultoria dela, só vê o plano depois de marcado como
  entregue, e das tarefas dela só consegue mudar o estado de feita. Um trigger
  na base de dados congela tudo o resto, para a política de UPDATE não permitir
  reescrever títulos ou prazos.

## Estrutura

```
src/
  lib/analiseSchema.ts   os 16 pontos do mapa mental (mexer aqui muda o ecrã)
  lib/marca.ts           o nome da tua marca (VITE_MARCA no .env)
  lib/types.ts           tipos partilhados
  pages/Consulta.tsx     o ecrã de reunião
  pages/PortalCliente.tsx  a vista da cliente
  components/            checklist, concorrentes, calendário, tarefas, plano
supabase/
  schema.sql             o schema completo (correr no SQL Editor)
  functions/             as três edge functions
```

## Correr localmente

```bash
npm install
cp .env.example .env    # preencher com o URL e a anon key do TEU Supabase
npm run dev             # porta 3070
```

O `.env` **não** anda no Git. Sem ele a app não arranca (falha com mensagem
explícita em vez de dar ecrã branco).

## Tornares-te gestora

Depois de criares o teu utilizador (Supabase → Authentication → Add user),
insere-o na tabela das gestoras (SQL Editor):

```sql
INSERT INTO public.cons_gestoras (user_id, name)
SELECT id, 'O Teu Nome' FROM auth.users WHERE email = 'tu@exemplo.com';
```

## Acrescentar um ponto à análise

Basta juntar o item em `src/lib/analiseSchema.ts` e a mesma chave em
`supabase/functions/_shared/analise.ts`. Não é preciso migration: os itens são
linhas em `cons_analysis_items`, identificadas por `item_key`.

## Personalizar

- **Cores e fonte do plano:** `supabase/functions/_shared/brand.ts`
- **Nome da marca no ecrã:** `VITE_MARCA` no `.env`
- **Voz dos textos da IA:** secrets `GESTORA_NOME` / `GESTORA_INSTAGRAM`
- E o resto… é pedires ao teu Claude Code. A base é tua.
