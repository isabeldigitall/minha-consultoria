import type { Rating } from "./analiseSchema";

export type Status =
  "rascunho" | "analisada" | "plano_gerado" | "entregue" | "concluida";

export const STATUS_LABEL: Record<Status, string> = {
  rascunho: "Rascunho",
  analisada: "Analisada",
  plano_gerado: "Plano gerado",
  entregue: "Entregue à cliente",
  concluida: "Concluída",
};

export type PerfilCliente = {
  comfort_camera?: number;
  comfort_tools?: number;
  digital_awareness?: number;
  notes?: string;
};

export type Consultation = {
  id: string;
  client_id: string | null;
  business_name: string;
  contact_name: string | null;
  email: string | null;
  phone: string | null;
  business_area: string | null;
  instagram: string | null;
  facebook: string | null;
  website: string | null;
  target_audience: string | null;
  goals: string | null;
  client_profile: PerfilCliente;
  meeting_date: string | null;
  status: Status;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type AnalysisItem = {
  id: string;
  consultation_id: string;
  section: string;
  item_key: string;
  rating: Rating | null;
  notes: string | null;
  source: "manual" | "ia";
};

export type Competitor = {
  id: string;
  consultation_id: string;
  handle: string;
  name: string | null;
  content_notes: string | null;
  stories_notes: string | null;
  data: Record<string, unknown> | null;
  position: number;
};

export type IdeaKind = "big_idea" | "tema" | "duvida";

export type CalendarIdea = {
  id: string;
  consultation_id: string;
  kind: IdeaKind;
  title: string;
  description: string | null;
  selected: boolean;
  source: "manual" | "ia";
  position: number;
};

export type Plan = {
  id: string;
  consultation_id: string;
  version: number;
  resumo: string | null;
  html: string | null;
  estado: "rascunho" | "final";
  created_at: string;
};

export type Task = {
  id: string;
  consultation_id: string;
  phase: string;
  title: string;
  description: string | null;
  owner: "cliente" | "gestora";
  due_date: string | null;
  done: boolean;
  done_at: string | null;
  reviewed: boolean;
  reviewed_at: string | null;
  review_notes: string | null;
  position: number;
};
