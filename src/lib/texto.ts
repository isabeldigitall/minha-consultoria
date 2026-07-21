// Marcas diacríticas combinantes (U+0300 a U+036F). O padrão é construído a
// partir de uma string para o ficheiro não depender de caracteres invisíveis.
const DIACRITICOS = new RegExp("[\\u0300-\\u036f]", "g");

/** Pesquisa insensível a acentos, como no CRM. */
export function semAcentos(s: string): string {
  return s.normalize("NFD").replace(DIACRITICOS, "").toLowerCase();
}

export function limparHandle(s: string | null | undefined): string {
  return (s ?? "").trim().replace(/^@/, "").replace(/\/$/, "");
}
