import { Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
import Login from "@/pages/Login";
import Convite from "@/pages/Convite";
import Dashboard from "@/pages/Dashboard";
import Consulta from "@/pages/Consulta";
import PortalCliente from "@/pages/PortalCliente";

function Carregando() {
  return (
    <div className="min-h-screen grid place-items-center bg-noite text-white">
      <div className="text-center">
        <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-white/20 border-t-pink" />
        <p className="text-sm text-white/70">A carregar…</p>
      </div>
    </div>
  );
}

function Rotas() {
  const { session, papel, loading } = useAuth();

  if (loading) return <Carregando />;

  return (
    <Routes>
      <Route path="/convite/:token" element={<Convite />} />
      <Route
        path="/login"
        element={session ? <Navigate to="/" replace /> : <Login />}
      />

      {!session ? (
        <Route path="*" element={<Navigate to="/login" replace />} />
      ) : papel === "gestora" ? (
        <>
          <Route path="/" element={<Dashboard />} />
          <Route path="/consulta/:id" element={<Consulta />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </>
      ) : papel === "cliente" ? (
        <>
          <Route path="/" element={<PortalCliente />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </>
      ) : (
        <Route path="*" element={<SemAcesso />} />
      )}
    </Routes>
  );
}

function SemAcesso() {
  const { sair, user } = useAuth();
  return (
    <div className="min-h-screen grid place-items-center bg-noite p-6 text-white">
      <div className="max-w-md text-center">
        <h1 className="text-2xl font-extrabold">Ainda não tens acesso</h1>
        <p className="mt-3 text-white/70">
          A sessão de {user?.email} está iniciada, mas não está ligada a nenhuma
          consultoria. Se recebeste um convite, abre o link que te enviámos.
        </p>
        <button onClick={sair} className="btn-primary mt-6">
          Terminar sessão
        </button>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Rotas />
    </AuthProvider>
  );
}
