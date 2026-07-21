import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Campo de texto que se grava sozinho.
 *
 * Durante a reunião ninguém carrega em "Guardar": escreve-se e passa-se à
 * frente. Grava 800ms depois da última tecla e outra vez ao sair do campo.
 * O valor vindo de fora só reescreve o que está no ecrã quando ainda não
 * houve escrita local, senão apagava o que a gestora está a escrever.
 */
export function CampoTexto({
  valor,
  aoGravar,
  label,
  dica,
  placeholder,
  linhas,
  type = "text",
}: {
  valor: string | null;
  aoGravar: (v: string) => void;
  label?: string;
  dica?: string;
  placeholder?: string;
  linhas?: number;
  type?: string;
}) {
  const [local, setLocal] = useState(valor ?? "");
  const tocado = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const aoGravarRef = useRef(aoGravar);
  aoGravarRef.current = aoGravar;

  useEffect(() => {
    if (!tocado.current) setLocal(valor ?? "");
  }, [valor]);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  function mudar(v: string) {
    tocado.current = true;
    setLocal(v);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => aoGravarRef.current(v), 800);
  }

  function sair() {
    if (timer.current) clearTimeout(timer.current);
    if (tocado.current) aoGravarRef.current(local);
  }

  const props = {
    className: "input",
    value: local,
    placeholder,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      mudar(e.target.value),
    onBlur: sair,
  };

  return (
    <div>
      {label && <label className="label">{label}</label>}
      {linhas ? (
        <textarea {...props} rows={linhas} />
      ) : (
        <input {...props} type={type} />
      )}
      {dica && <p className="mt-1.5 text-xs text-slate-500">{dica}</p>}
    </div>
  );
}

/** Escala de 1 a 5 em botões, para o perfil do cliente. */
export function Escala({
  valor,
  aoMudar,
  label,
  min,
  max,
}: {
  valor: number | undefined;
  aoMudar: (v: number) => void;
  label: string;
  min: string;
  max: string;
}) {
  return (
    <div>
      <label className="label">{label}</label>
      <div className="flex gap-1.5">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => aoMudar(n)}
            className={`h-10 flex-1 rounded-xl text-sm font-bold transition ${
              valor === n
                ? "bg-pink text-white shadow-sm"
                : "bg-slate-100 text-slate-500 hover:bg-slate-200"
            }`}
          >
            {n}
          </button>
        ))}
      </div>
      <div className="mt-1.5 flex justify-between text-[11px] text-slate-400">
        <span>{min}</span>
        <span>{max}</span>
      </div>
    </div>
  );
}

export function Seccao({
  titulo,
  descricao,
  acao,
  children,
}: {
  titulo: string;
  descricao?: string;
  acao?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="card p-6">
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-extrabold text-noite">{titulo}</h2>
          {descricao && (
            <p className="mt-1 text-sm text-slate-500">{descricao}</p>
          )}
        </div>
        {acao}
      </div>
      {children}
    </section>
  );
}
