// Cliente mínimo da Anthropic API, no mesmo padrão do gerar-proposta do CRM.
export const MODEL = "claude-sonnet-4-5";

type Tool = {
  name: string;
  description: string;
  input_schema: Record<string, unknown>;
};

async function post(apiKey: string, body: Record<string, unknown>) {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({ model: MODEL, ...body }),
  });
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`Claude API ${res.status}: ${txt}`);
  }
  return await res.json();
}

/** Resposta em texto livre. */
export async function callClaude(
  apiKey: string,
  opts: { max_tokens: number; system: string; user: string },
): Promise<string> {
  const data = await post(apiKey, {
    max_tokens: opts.max_tokens,
    system: opts.system,
    messages: [{ role: "user", content: opts.user }],
  });
  return (data.content || [])
    .filter((b: { type: string }) => b.type === "text")
    .map((b: { text: string }) => b.text)
    .join("");
}

/**
 * Resposta estruturada via tool use: o modelo é obrigado a chamar a ferramenta,
 * por isso o JSON vem sempre validado contra o schema em vez de ser texto solto.
 */
export async function callClaudeJson<T>(
  apiKey: string,
  opts: { max_tokens: number; system: string; user: string; tool: Tool },
): Promise<T> {
  const data = await post(apiKey, {
    max_tokens: opts.max_tokens,
    system: opts.system,
    messages: [{ role: "user", content: opts.user }],
    tools: [opts.tool],
    tool_choice: { type: "tool", name: opts.tool.name },
  });
  const block = (data.content || []).find(
    (b: { type: string; name?: string }) =>
      b.type === "tool_use" && b.name === opts.tool.name,
  );
  if (!block) {
    throw new Error(
      "A IA não devolveu uma resposta estruturada. Tenta de novo.",
    );
  }
  return block.input as T;
}
