import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";

type Info = {
  business_name: string;
  email: string;
  name: string | null;
  valid: boolean;
};

export default function Convite() {
  const { token = "" } = useParams();
  const navegar = useNavigate();
  const { session, recarregar } = useAuth();

  const [info, setInfo] = useState<Info | null>(null);
  const [aCarregar, setACarregar] = useState(true);
  const [password, setPassword] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [aSubmeter, setASubmeter] = useState(false);
  const [avisoEmail, setAvisoEmail] = useState(false);

  useEffect(() => {
    supabase
      .rpc("cons_invite_info", { _token: token })
      .then(({ data, error }) => {
        if (error || !data || (Array.isArray(data) && data.length === 0)) {
          setErro(
            "Este convite não existe. Confirma o link com a tua gestora.",
          );
        } else {
          setInfo(Array.isArray(data) ? data[0] : data);
        }
        setACarregar(false);
      });
  }, [token]);

  /** Já tem sessão iniciada: é só aceitar. */
  async function aceitarComSessaoAtual() {
    setASubmeter(true);
    setErro(null);
    const { error } = await supabase.rpc("cons_accept_invite", {
      _token: token,
    });
    if (error) {
      setErro(error.message);
      setASubmeter(false);
      return;
    }
    await recarregar();
    navegar("/", { replace: true });
  }

  /** Primeira vez: cria a conta com o email do convite e aceita. */
  async function criarConta(e: React.FormEvent) {
    e.preventDefault();
    if (!info) return;
    setASubmeter(true);
    setErro(null);

    const { error: erroRegisto } = await supabase.auth.signUp({
      email: info.email,
      password,
      options: { data: { name: info.name ?? "" } },
    });

    // Já existia conta com este email: tenta entrar com a palavra-passe dada.
    if (
      erroRegisto &&
      !/already registered|already exists/i.test(erroRegisto.message)
    ) {
      setErro(erroRegisto.message);
      setASubmeter(false);
      return;
    }

    const { data: sessao } = await supabase.auth.getSession();
    if (!sessao.session) {
      const { error: erroEntrada } = await supabase.auth.signInWithPassword({
        email: info.email,
        password,
      });
      if (erroEntrada) {
        // Conta criada mas a precisar de confirmação por email.
        setAvisoEmail(true);
        setASubmeter(false);
        return;
      }
    }

    const { error: erroConvite } = await supabase.rpc("cons_accept_invite", {
      _token: token,
    });
    if (erroConvite) {
      setErro(erroConvite.message);
      setASubmeter(false);
      return;
    }

    await recarregar();
    navegar("/", { replace: true });
  }

  if (aCarregar) {
    return (
      <div className="min-h-screen grid place-items-center bg-noite text-white/60">
        A carregar o convite…
      </div>
    );
  }

  return (
    <div className="min-h-screen grid place-items-center bg-noite p-6">
      <div className="w-full max-w-md">
        {erro && !info ? (
          <div className="card p-6 text-center">
            <p className="text-rose-600">{erro}</p>
          </div>
        ) : info && !info.valid ? (
          <div className="card p-6 text-center">
            <h1 className="text-xl font-extrabold">Convite expirado</h1>
            <p className="mt-2 text-sm text-slate-600">
              Este convite já passou do prazo. Pede um novo à tua gestora.
            </p>
          </div>
        ) : avisoEmail ? (
          <div className="card p-6 text-center">
            <h1 className="text-xl font-extrabold">Confirma o teu email</h1>
            <p className="mt-2 text-sm text-slate-600">
              Enviámos-te um email para {info?.email}. Confirma e volta a abrir
              este link para entrares.
            </p>
          </div>
        ) : (
          <div className="card p-7">
            <p className="text-xs font-bold uppercase tracking-wider text-pink">
              O teu plano de trabalho
            </p>
            <h1 className="mt-2 text-2xl font-black text-noite">
              {info?.business_name}
            </h1>
            <p className="mt-3 text-sm text-slate-600">
              Olá{info?.name ? ` ${info.name}` : ""}, aqui vais acompanhar as
              tarefas do teu plano e marcar o que já está feito.
            </p>

            {session ? (
              <>
                <p className="mt-5 rounded-xl bg-slate-50 px-3 py-2.5 text-sm text-slate-600">
                  Tens sessão iniciada como {session.user.email}.
                </p>
                {erro && (
                  <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">
                    {erro}
                  </p>
                )}
                <button
                  onClick={aceitarComSessaoAtual}
                  className="btn-primary mt-4 w-full"
                  disabled={aSubmeter}
                >
                  {aSubmeter ? "A entrar…" : "Entrar no meu plano"}
                </button>
              </>
            ) : (
              <form onSubmit={criarConta} className="mt-6 space-y-4">
                <div>
                  <label className="label">Email</label>
                  <input
                    className="input bg-slate-50"
                    value={info?.email ?? ""}
                    disabled
                  />
                </div>
                <div>
                  <label className="label">Escolhe uma palavra-passe</label>
                  <input
                    type="password"
                    className="input"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    minLength={8}
                    required
                    autoFocus
                  />
                  <p className="mt-1.5 text-xs text-slate-500">
                    Mínimo 8 caracteres.
                  </p>
                </div>

                {erro && (
                  <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">
                    {erro}
                  </p>
                )}

                <button
                  type="submit"
                  className="btn-primary w-full"
                  disabled={aSubmeter}
                >
                  {aSubmeter ? "A criar…" : "Criar acesso e ver o plano"}
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
