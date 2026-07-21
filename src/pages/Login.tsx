import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { MARCA } from "@/lib/marca";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [aEntrar, setAEntrar] = useState(false);

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    setAEntrar(true);
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) {
      setErro(
        error.message.includes("Invalid login")
          ? "Email ou palavra-passe errados."
          : error.message,
      );
      setAEntrar(false);
    }
    // Com sucesso, o AuthProvider trata do encaminhamento.
  }

  return (
    <div className="min-h-screen grid place-items-center bg-noite p-6">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-black text-white">Consultoria</h1>
          <p className="mt-2 text-sm text-white/60">{MARCA}</p>
        </div>

        <form onSubmit={entrar} className="card p-6 space-y-4">
          <div>
            <label className="label">Email</label>
            <input
              type="email"
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoFocus
            />
          </div>
          <div>
            <label className="label">Palavra-passe</label>
            <input
              type="password"
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          {erro && (
            <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {erro}
            </p>
          )}

          <button
            type="submit"
            className="btn-primary w-full"
            disabled={aEntrar}
          >
            {aEntrar ? "A entrar…" : "Entrar"}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-white/40">
          Recebeste um convite? Abre o link que te enviámos.
        </p>
      </div>
    </div>
  );
}
