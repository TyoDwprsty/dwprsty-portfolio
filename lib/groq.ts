// Server only: reads GROQ_API_KEY.
const ENDPOINT = "https://api.groq.com/openai/v1/chat/completions";
const DEFAULT_MODEL = "openai/gpt-oss-120b";

export class GroqError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

/** One chat completion in JSON mode; returns the parsed object the model replied with. */
export async function groqJson(system: string, user: string): Promise<Record<string, unknown>> {
  // GROK_API_KEY is accepted too: an easy typo for the same Groq key.
  const apiKey = process.env.GROQ_API_KEY || process.env.GROK_API_KEY;
  if (!apiKey) throw new GroqError("GROQ_API_KEY isn't set on the server.", 503);
  const model = process.env.GROQ_MODEL || DEFAULT_MODEL;

  let res: Response;
  try {
    res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
        response_format: { type: "json_object" },
        temperature: 0.4,
        max_completion_tokens: 4096,
        // gpt-oss models think before answering; this job doesn't need much of it.
        ...(model.startsWith("openai/gpt-oss") && { reasoning_effort: "low" }),
      }),
      signal: AbortSignal.timeout(45_000),
      cache: "no-store",
    });
  } catch (err) {
    console.error("Groq request failed:", err);
    throw new GroqError("Couldn't reach Groq. Try again in a moment.", 502);
  }

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    console.error(`Groq responded ${res.status}:`, detail.slice(0, 500));
    if (res.status === 401) throw new GroqError("Groq rejected the API key. Check GROQ_API_KEY.", 502);
    if (res.status === 429) throw new GroqError("Groq rate limit reached. Wait a minute and try again.", 429);
    throw new GroqError("Groq couldn't process the text. Try again.", 502);
  }

  const data = (await res.json().catch(() => null)) as { choices?: { message?: { content?: string } }[] } | null;
  const content = data?.choices?.[0]?.message?.content;
  try {
    const parsed: unknown = JSON.parse(content ?? "");
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) return parsed as Record<string, unknown>;
  } catch {
    // fall through
  }
  console.error("Groq returned unexpected content:", content?.slice(0, 500));
  throw new GroqError("Groq returned an unexpected answer. Try again.", 502);
}
