-- Minha Consultoria — schema completo (correr uma vez no SQL Editor do Supabase)
-- Da reunião ao plano de trabalho: recolhe o diagnóstico durante a consultoria,
-- gera o plano com IA e entrega à cliente uma lista de tarefas que ela marca como feitas.
--
-- Papéis: a GESTORA (tu) gere tudo; a CLIENTE entra por convite e só marca
-- tarefas como feitas. A gestora é quem estiver na tabela cons_gestoras.

-- ---------------------------------------------------------------------------
-- 0. Gestoras (quem manda na ferramenta — normalmente só tu)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.cons_gestoras (
  user_id     uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name        text,
  created_at  timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.cons_gestoras ENABLE ROW LEVEL SECURITY;

-- Sou gestora? (SECURITY DEFINER para poder ser usada nas políticas RLS)
CREATE OR REPLACE FUNCTION public.cons_is_gestora(_user_id uuid DEFAULT auth.uid())
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $fn$
  SELECT EXISTS (
    SELECT 1 FROM public.cons_gestoras g WHERE g.user_id = _user_id
  );
$fn$;

GRANT EXECUTE ON FUNCTION public.cons_is_gestora(uuid) TO anon, authenticated;

-- A gestora vê a própria linha (a app usa isto para descobrir o papel).
DROP POLICY IF EXISTS cons_gestoras_self ON public.cons_gestoras;
CREATE POLICY cons_gestoras_self ON public.cons_gestoras
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- 1. Consultoria (a ficha da reunião)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.cons_consultations (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  -- Identificação (mapa mental: área de negócio)
  business_name   text NOT NULL,
  contact_name    text,
  email           text,
  phone           text,
  business_area   text,                 -- informação dada pelo cliente
  instagram       text,                 -- handle sem @
  facebook        text,
  website         text,

  -- Mapa mental: público-alvo e objetivo
  target_audience text,                 -- quem o cliente quer atingir com as redes sociais
  goals           text,                 -- objetivo com as redes sociais

  -- Mapa mental: perfil do cliente (à vontade / consciência digital)
  client_profile  jsonb NOT NULL DEFAULT '{}'::jsonb,
  -- { comfort_camera: 1..5, comfort_tools: 1..5, digital_awareness: 1..5, notes: text }

  meeting_date    date,
  status          text NOT NULL DEFAULT 'rascunho',
  -- rascunho | analisada | plano_gerado | entregue | concluida

  notes           text,
  created_by      uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS cons_consultations_created_idx
  ON public.cons_consultations (created_at DESC);

-- ---------------------------------------------------------------------------
-- 2. Análise do perfil existente (a checklist de cliques)
-- ---------------------------------------------------------------------------
-- Uma linha por item do mapa mental. As chaves vivem no frontend
-- (src/lib/analiseSchema.ts) para a lista poder crescer sem migration.
CREATE TABLE IF NOT EXISTS public.cons_analysis_items (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  consultation_id  uuid NOT NULL REFERENCES public.cons_consultations(id) ON DELETE CASCADE,
  section          text NOT NULL,       -- perfil | biografia | destaques | feed
  item_key         text NOT NULL,       -- foto_perfil | bio_descricao | feed_consistencia | ...
  rating           text,                -- bom | melhorar | inexistente | na
  notes            text,
  source           text NOT NULL DEFAULT 'manual',  -- manual | ia (pré-análise Apify+Claude)
  updated_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (consultation_id, item_key)
);

CREATE INDEX IF NOT EXISTS cons_analysis_items_consult_idx
  ON public.cons_analysis_items (consultation_id);

-- ---------------------------------------------------------------------------
-- 3. Concorrentes
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.cons_competitors (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  consultation_id  uuid NOT NULL REFERENCES public.cons_consultations(id) ON DELETE CASCADE,
  handle           text NOT NULL,
  name             text,
  content_notes    text,                -- conteúdo do concorrente
  stories_notes    text,                -- stories
  data             jsonb,               -- bruto do Apify (seguidores, últimos posts)
  position         int NOT NULL DEFAULT 0,
  created_at       timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS cons_competitors_consult_idx
  ON public.cons_competitors (consultation_id);

-- ---------------------------------------------------------------------------
-- 4. Calendário: Big Idea, temas e dúvidas do público
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.cons_calendar_ideas (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  consultation_id  uuid NOT NULL REFERENCES public.cons_consultations(id) ON DELETE CASCADE,
  kind             text NOT NULL,       -- big_idea | tema | duvida
  title            text NOT NULL,
  description      text,
  selected         boolean NOT NULL DEFAULT false,
  source           text NOT NULL DEFAULT 'manual',  -- manual | ia
  position         int NOT NULL DEFAULT 0,
  created_at       timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS cons_calendar_ideas_consult_idx
  ON public.cons_calendar_ideas (consultation_id, kind);

-- ---------------------------------------------------------------------------
-- 5. Plano de trabalho gerado
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.cons_plans (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  consultation_id  uuid NOT NULL REFERENCES public.cons_consultations(id) ON DELETE CASCADE,
  version          int NOT NULL DEFAULT 1,
  resumo           text,                -- síntese curta para a galeria
  html             text,                -- documento autocontido com a marca
  estado           text NOT NULL DEFAULT 'rascunho',  -- rascunho | final
  created_by       uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at       timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS cons_plans_consult_idx
  ON public.cons_plans (consultation_id, version DESC);

-- ---------------------------------------------------------------------------
-- 6. Tarefas (o que a cliente marca como feito)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.cons_tasks (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  consultation_id  uuid NOT NULL REFERENCES public.cons_consultations(id) ON DELETE CASCADE,
  phase            text NOT NULL DEFAULT 'Fase 1',
  title            text NOT NULL,
  description      text,
  owner            text NOT NULL DEFAULT 'cliente',   -- cliente | gestora
  due_date         date,
  done             boolean NOT NULL DEFAULT false,
  done_at          timestamptz,
  done_by          uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  -- Revisão da gestora depois de a cliente marcar como feita
  reviewed         boolean NOT NULL DEFAULT false,
  reviewed_at      timestamptz,
  review_notes     text,
  position         int NOT NULL DEFAULT 0,
  created_at       timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS cons_tasks_consult_idx
  ON public.cons_tasks (consultation_id, position);
CREATE INDEX IF NOT EXISTS cons_tasks_pendentes_idx
  ON public.cons_tasks (done, reviewed) WHERE done AND NOT reviewed;

-- ---------------------------------------------------------------------------
-- 7. Acesso da cliente (login por convite)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.cons_client_users (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  consultation_id  uuid NOT NULL REFERENCES public.cons_consultations(id) ON DELETE CASCADE,
  user_id          uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  email            text,
  name             text,
  created_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (consultation_id, user_id)
);

CREATE INDEX IF NOT EXISTS cons_client_users_user_idx
  ON public.cons_client_users (user_id);

CREATE TABLE IF NOT EXISTS public.cons_invites (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  consultation_id  uuid NOT NULL REFERENCES public.cons_consultations(id) ON DELETE CASCADE,
  email            text NOT NULL,
  name             text,
  token            text NOT NULL UNIQUE,
  accepted_at      timestamptz,
  accepted_by      uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  expires_at       timestamptz NOT NULL DEFAULT (now() + interval '30 days'),
  created_by       uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at       timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS cons_invites_token_idx ON public.cons_invites (token);

-- ---------------------------------------------------------------------------
-- 8. Helper: esta consultoria é minha (sou a cliente dela)?
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.cons_is_client(_consultation_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.cons_client_users cu
    WHERE cu.consultation_id = _consultation_id
      AND cu.user_id = auth.uid()
  );
$$;

-- ---------------------------------------------------------------------------
-- 9. RLS
--    Regra: a gestora gere tudo. A cliente só vê a consultoria dela,
--    e das tarefas dela só pode mexer no "done".
-- ---------------------------------------------------------------------------
ALTER TABLE public.cons_consultations  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cons_analysis_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cons_competitors    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cons_calendar_ideas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cons_plans          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cons_tasks          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cons_client_users   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cons_invites        ENABLE ROW LEVEL SECURITY;

-- Gestora: acesso total a tudo
DROP POLICY IF EXISTS cons_consultations_gestora ON public.cons_consultations;
CREATE POLICY cons_consultations_gestora ON public.cons_consultations
  FOR ALL TO authenticated
  USING (public.cons_is_gestora(auth.uid()))
  WITH CHECK (public.cons_is_gestora(auth.uid()));

DROP POLICY IF EXISTS cons_analysis_items_gestora ON public.cons_analysis_items;
CREATE POLICY cons_analysis_items_gestora ON public.cons_analysis_items
  FOR ALL TO authenticated
  USING (public.cons_is_gestora(auth.uid()))
  WITH CHECK (public.cons_is_gestora(auth.uid()));

DROP POLICY IF EXISTS cons_competitors_gestora ON public.cons_competitors;
CREATE POLICY cons_competitors_gestora ON public.cons_competitors
  FOR ALL TO authenticated
  USING (public.cons_is_gestora(auth.uid()))
  WITH CHECK (public.cons_is_gestora(auth.uid()));

DROP POLICY IF EXISTS cons_calendar_ideas_gestora ON public.cons_calendar_ideas;
CREATE POLICY cons_calendar_ideas_gestora ON public.cons_calendar_ideas
  FOR ALL TO authenticated
  USING (public.cons_is_gestora(auth.uid()))
  WITH CHECK (public.cons_is_gestora(auth.uid()));

DROP POLICY IF EXISTS cons_plans_gestora ON public.cons_plans;
CREATE POLICY cons_plans_gestora ON public.cons_plans
  FOR ALL TO authenticated
  USING (public.cons_is_gestora(auth.uid()))
  WITH CHECK (public.cons_is_gestora(auth.uid()));

DROP POLICY IF EXISTS cons_tasks_gestora ON public.cons_tasks;
CREATE POLICY cons_tasks_gestora ON public.cons_tasks
  FOR ALL TO authenticated
  USING (public.cons_is_gestora(auth.uid()))
  WITH CHECK (public.cons_is_gestora(auth.uid()));

DROP POLICY IF EXISTS cons_client_users_gestora ON public.cons_client_users;
CREATE POLICY cons_client_users_gestora ON public.cons_client_users
  FOR ALL TO authenticated
  USING (public.cons_is_gestora(auth.uid()))
  WITH CHECK (public.cons_is_gestora(auth.uid()));

DROP POLICY IF EXISTS cons_invites_gestora ON public.cons_invites;
CREATE POLICY cons_invites_gestora ON public.cons_invites
  FOR ALL TO authenticated
  USING (public.cons_is_gestora(auth.uid()))
  WITH CHECK (public.cons_is_gestora(auth.uid()));

-- Cliente: lê a sua consultoria
DROP POLICY IF EXISTS cons_consultations_cliente_read ON public.cons_consultations;
CREATE POLICY cons_consultations_cliente_read ON public.cons_consultations
  FOR SELECT TO authenticated
  USING (public.cons_is_client(id));

-- Cliente: lê o plano final (nunca os rascunhos)
DROP POLICY IF EXISTS cons_plans_cliente_read ON public.cons_plans;
CREATE POLICY cons_plans_cliente_read ON public.cons_plans
  FOR SELECT TO authenticated
  USING (estado = 'final' AND public.cons_is_client(consultation_id));

-- Cliente: vê a sua própria linha de acesso (para a app saber a que consultoria pertence)
DROP POLICY IF EXISTS cons_client_users_self ON public.cons_client_users;
CREATE POLICY cons_client_users_self ON public.cons_client_users
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

-- Cliente: lê as tarefas da sua consultoria
DROP POLICY IF EXISTS cons_tasks_cliente_read ON public.cons_tasks;
CREATE POLICY cons_tasks_cliente_read ON public.cons_tasks
  FOR SELECT TO authenticated
  USING (public.cons_is_client(consultation_id));

-- Cliente: marca como feito. A trigger abaixo garante que só o "done" muda.
DROP POLICY IF EXISTS cons_tasks_cliente_update ON public.cons_tasks;
CREATE POLICY cons_tasks_cliente_update ON public.cons_tasks
  FOR UPDATE TO authenticated
  USING (owner = 'cliente' AND public.cons_is_client(consultation_id))
  WITH CHECK (owner = 'cliente' AND public.cons_is_client(consultation_id));

-- ---------------------------------------------------------------------------
-- 10. Trigger: a cliente só pode mexer no estado "feito"
--     (a política de UPDATE sozinha deixaria reescrever título, prazo, revisão…)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.cons_tasks_guard()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Gestora não tem restrições.
  IF public.cons_is_gestora(auth.uid()) THEN
    IF NEW.done AND NOT OLD.done THEN
      NEW.done_at := now();
      NEW.done_by := auth.uid();
    ELSIF NOT NEW.done AND OLD.done THEN
      NEW.done_at := NULL;
      NEW.done_by := NULL;
    END IF;
    RETURN NEW;
  END IF;

  -- Cliente: congela tudo o que não seja o "done".
  NEW.consultation_id := OLD.consultation_id;
  NEW.phase           := OLD.phase;
  NEW.title           := OLD.title;
  NEW.description     := OLD.description;
  NEW.owner           := OLD.owner;
  NEW.due_date        := OLD.due_date;
  NEW.position        := OLD.position;
  NEW.created_at      := OLD.created_at;
  NEW.reviewed        := OLD.reviewed;
  NEW.reviewed_at     := OLD.reviewed_at;
  NEW.review_notes    := OLD.review_notes;

  IF NEW.done AND NOT OLD.done THEN
    NEW.done_at := now();
    NEW.done_by := auth.uid();
    -- Voltou a ser feita: a gestora tem de rever outra vez.
    NEW.reviewed := false;
    NEW.reviewed_at := NULL;
  ELSIF NOT NEW.done AND OLD.done THEN
    NEW.done_at := NULL;
    NEW.done_by := NULL;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS cons_tasks_guard_trg ON public.cons_tasks;
CREATE TRIGGER cons_tasks_guard_trg
  BEFORE UPDATE ON public.cons_tasks
  FOR EACH ROW EXECUTE FUNCTION public.cons_tasks_guard();

-- ---------------------------------------------------------------------------
-- 11. updated_at automático
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.cons_touch_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS cons_consultations_touch ON public.cons_consultations;
CREATE TRIGGER cons_consultations_touch
  BEFORE UPDATE ON public.cons_consultations
  FOR EACH ROW EXECUTE FUNCTION public.cons_touch_updated_at();

DROP TRIGGER IF EXISTS cons_analysis_items_touch ON public.cons_analysis_items;
CREATE TRIGGER cons_analysis_items_touch
  BEFORE UPDATE ON public.cons_analysis_items
  FOR EACH ROW EXECUTE FUNCTION public.cons_touch_updated_at();

-- ---------------------------------------------------------------------------
-- 12. Aceitar convite (a cliente já autenticada troca o token por acesso)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.cons_accept_invite(_token text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  inv public.cons_invites%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Tens de iniciar sessão primeiro.';
  END IF;

  SELECT * INTO inv FROM public.cons_invites WHERE token = _token;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Convite inválido.';
  END IF;

  IF inv.expires_at < now() THEN
    RAISE EXCEPTION 'Este convite expirou. Pede um novo à tua gestora.';
  END IF;

  INSERT INTO public.cons_client_users (consultation_id, user_id, email, name)
  VALUES (inv.consultation_id, auth.uid(), inv.email, inv.name)
  ON CONFLICT (consultation_id, user_id) DO NOTHING;

  UPDATE public.cons_invites
     SET accepted_at = COALESCE(accepted_at, now()),
         accepted_by = COALESCE(accepted_by, auth.uid())
   WHERE id = inv.id;

  RETURN inv.consultation_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.cons_accept_invite(text) TO authenticated;

-- Ver o convite antes de aceitar (nome do negócio, para a página de boas-vindas).
CREATE OR REPLACE FUNCTION public.cons_invite_info(_token text)
RETURNS TABLE (business_name text, email text, name text, valid boolean)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT c.business_name, i.email, i.name, (i.expires_at >= now()) AS valid
    FROM public.cons_invites i
    JOIN public.cons_consultations c ON c.id = i.consultation_id
   WHERE i.token = _token;
$$;

GRANT EXECUTE ON FUNCTION public.cons_invite_info(text) TO anon, authenticated;
