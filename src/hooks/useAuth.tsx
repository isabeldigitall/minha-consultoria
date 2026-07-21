import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";

type Papel = "gestora" | "cliente" | "desconhecido";

type AuthCtx = {
  session: Session | null;
  user: User | null;
  papel: Papel;
  /** Consultoria a que a cliente tem acesso (só preenchido quando papel = cliente). */
  consultationId: string | null;
  loading: boolean;
  sair: () => Promise<void>;
  recarregar: () => Promise<void>;
};

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [papel, setPapel] = useState<Papel>("desconhecido");
  const [consultationId, setConsultationId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  async function descobrirPapel(uid: string | undefined) {
    if (!uid) {
      setPapel("desconhecido");
      setConsultationId(null);
      return;
    }

    // Gestora: está na tabela cons_gestoras (a RLS só a deixa ver a própria linha).
    const { data: gestora } = await supabase
      .from("cons_gestoras")
      .select("user_id")
      .eq("user_id", uid)
      .maybeSingle();

    if (gestora) {
      setPapel("gestora");
      setConsultationId(null);
      return;
    }

    // Cliente: tem acesso a uma consultoria.
    const { data: acesso } = await supabase
      .from("cons_client_users")
      .select("consultation_id")
      .eq("user_id", uid)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (acesso) {
      setPapel("cliente");
      setConsultationId(acesso.consultation_id);
    } else {
      setPapel("desconhecido");
      setConsultationId(null);
    }
  }

  useEffect(() => {
    let vivo = true;

    supabase.auth.getSession().then(async ({ data }) => {
      if (!vivo) return;
      setSession(data.session);
      await descobrirPapel(data.session?.user.id);
      setLoading(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange(
      async (_evento, nova) => {
        if (!vivo) return;
        setSession(nova);
        await descobrirPapel(nova?.user.id);
        setLoading(false);
      },
    );

    return () => {
      vivo = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const valor: AuthCtx = {
    session,
    user: session?.user ?? null,
    papel,
    consultationId,
    loading,
    sair: async () => {
      await supabase.auth.signOut();
    },
    recarregar: async () => {
      const { data } = await supabase.auth.getSession();
      setSession(data.session);
      await descobrirPapel(data.session?.user.id);
    },
  };

  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth tem de estar dentro do AuthProvider");
  return ctx;
}
