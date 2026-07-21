// O nome da tua marca, mostrado no login e no cabeçalho.
// Define VITE_MARCA no .env; sem ele fica o genérico.
export const MARCA =
  (import.meta.env.VITE_MARCA as string | undefined) ||
  "Gestão de Redes Sociais";
