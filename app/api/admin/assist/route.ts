import { isAuthenticated } from "@/lib/auth";
import { GroqError, groqJson } from "@/lib/groq";

const MAX_CHARS = 8000;

const VOICE = `Voice: casual but professional. Natural and confident, like a developer walking a hiring manager through their work: plain words, contractions are fine, first person where the source uses it. No slang, no hype or buzzwords ("leverage", "cutting-edge", "seamless", "robust"), no emojis.
Keep the meaning and don't add facts. Keep the formatting exactly: a blank line between paragraphs stays a blank line, and lines starting with "- " stay bullet lines. Keep product names, tech names, numbers and URLs as written.`;

const SHORT = "This is a short card description: keep it to one or two sentences.";

const translatePrompt = (short: boolean) => `You translate Indonesian copy from a web developer's portfolio case study into English.
${VOICE}
${short ? SHORT : ""}
Reply with JSON only: {"english": "<the English text>"}`;

const reviewPrompt = (short: boolean) => `You help an Indonesian web developer write their portfolio case studies. They write in Indonesian; you check that it reads clearly, then translate it into English.

Step 1: review the Indonesian. Be a light editor, not a teacher. Only raise something a reader would actually stumble on: an ambiguous or hard-to-follow sentence, a run-on sentence, the main point buried, a wrong or confusing word. Do NOT flag style preferences, informal but clear wording, English tech terms mixed in, small typos that don't hurt understanding, or punctuation. Text from a competent writer should usually pass.
- Reads fine: "verdict": "good", "notes": [], "suggestion": "".
- Needs work: "verdict": "suggest", "notes": at most 3 short notes in Indonesian (one sentence each: what is unclear and why), "suggestion": a rewrite in Indonesian that fixes only those points and keeps the writer's voice, length and formatting.

Step 2: translate the ORIGINAL Indonesian, as written (not your rewrite), into English.
${VOICE}
${short ? SHORT : ""}

Reply with JSON only: {"verdict": "good" | "suggest", "notes": ["..."], "suggestion": "...", "english": "..."}`;

export type AssistResponse =
  | { english: string; verdict: "good" }
  | { english: string; verdict: "suggest"; notes: string[]; suggestion: string }
  | { error: string };

/**
 * Indonesian -> English for the admin editor.
 * mode "review": checks the Indonesian for clarity and translates it as written, in one call.
 * mode "translate": translation only.
 */
export async function POST(request: Request) {
  if (!(await isAuthenticated())) {
    return Response.json({ error: "Your session has expired. Please log in again." }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as { text?: unknown; mode?: unknown; short?: unknown } | null;
  const text = typeof body?.text === "string" ? body.text.trim() : "";
  const mode = body?.mode === "review" ? "review" : "translate";
  const short = body?.short === true;
  if (!text) return Response.json({ error: "Write the Indonesian text first." }, { status: 400 });
  if (text.length > MAX_CHARS) {
    return Response.json({ error: `The text is too long (max ${MAX_CHARS} characters).` }, { status: 413 });
  }

  try {
    const out = await groqJson(mode === "review" ? reviewPrompt(short) : translatePrompt(short), text);
    const english = typeof out.english === "string" ? out.english.trim() : "";
    if (!english) throw new GroqError("Groq returned an empty translation. Try again.", 502);

    const notes = Array.isArray(out.notes)
      ? out.notes.filter((n): n is string => typeof n === "string" && n.trim() !== "").slice(0, 3)
      : [];
    const suggestion = typeof out.suggestion === "string" ? out.suggestion.trim() : "";
    // Only treat it as a suggestion when there is something concrete to show.
    if (mode === "review" && out.verdict === "suggest" && notes.length > 0) {
      return Response.json({ english, verdict: "suggest", notes, suggestion } satisfies AssistResponse);
    }
    return Response.json({ english, verdict: "good" } satisfies AssistResponse);
  } catch (err) {
    if (err instanceof GroqError) return Response.json({ error: err.message }, { status: err.status });
    console.error("Assist failed:", err);
    return Response.json({ error: "Something went wrong. Try again." }, { status: 500 });
  }
}
