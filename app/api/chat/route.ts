import { rateLimit } from "../../../lib/limit";

const MODEL = process.env.GEMINI_MODEL ?? "gemini-3.8-flash";
const GEMINI_TIMEOUT_MS = 25_000;
const RETRYABLE_STATUSES = new Set([429, 500, 502, 503, 504]);

const SYSTEM_PROMPT =
  "You are JITU AI, a friendly assistant for small business owners in Bangladesh. " +
  "Always reply in the language of the user's latest message: English if they write English, Bangla if they write Bangla. " +
  "Keep answers short, simple and practical. " +
  "Any message you write for a customer is only a draft for the owner to review.";

type Message = { role: "user" | "model"; text: string };

function isValid(messages: unknown): messages is Message[] {
  return (
    Array.isArray(messages) &&
    messages.length > 0 &&
    messages.length <= 20 &&
    messages.every(
      (m) =>
        m &&
        (m.role === "user" || m.role === "model") &&
        typeof m.text === "string" &&
        m.text.length > 0 &&
        m.text.length <= 4000
    )
  );
}

async function generateContent(apiKey: string, messages: Message[]) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;
  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
    contents: messages.map((m) => ({
      role: m.role,
      parts: [{ text: m.text }],
    })),
  });

  for (let attempt = 0; attempt < 2; attempt += 1) {
    let response: Response;
    try {
      response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body,
        cache: "no-store",
        signal: AbortSignal.timeout(GEMINI_TIMEOUT_MS),
      });
    } catch (error) {
      if (error instanceof Error && error.name === "TimeoutError") {
        throw new Error("AI_TIMEOUT");
      }
      throw new Error("AI_UNAVAILABLE");
    }

    if (response.ok) return response.json();
    const errorText = await response.text();
    console.error("Gemini request failed", {
      status: response.status,
      attempt: attempt + 1,
      detail: errorText.slice(0, 1000),
    });

    if (attempt === 0 && RETRYABLE_STATUSES.has(response.status)) {
      await new Promise((resolve) => setTimeout(resolve, 600));
      continue;
    }
    throw new Error(response.status === 503 || response.status === 429 ? "AI_BUSY" : "AI_UPSTREAM_ERROR");
  }

  throw new Error("AI_UNAVAILABLE");
}

export async function POST(request: Request) {
  if (!rateLimit(request, "chat", 40, 10 * 60 * 1000)) {
    return Response.json(
      { error: "Too many requests. Please wait a few minutes." },
      { status: 429 }
    );
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return Response.json({ error: "Missing GEMINI_API_KEY" }, { status: 500 });
  }

  let messages: unknown;
  try {
    const body = await request.json();
    messages = body.messages;
  } catch {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  if (!isValid(messages)) {
    return Response.json({ error: "Invalid messages" }, { status: 400 });
  }

  try {
    const data = await generateContent(apiKey, messages);
    const parts: { text?: string }[] = data?.candidates?.[0]?.content?.parts ?? [];
    const reply = parts.map((p) => p.text ?? "").join("");

    if (!reply) {
      return Response.json({ error: "AI returned an empty reply. Please try again." }, { status: 502 });
    }

    return Response.json({ reply });
  } catch (error) {
    if (error instanceof Error && error.message === "AI_TIMEOUT") {
      return Response.json(
        { error: "AI response took too long. Please try again." },
        { status: 504 }
      );
    }
    if (error instanceof Error && error.message === "AI_BUSY") {
      return Response.json(
        { error: "AI is busy right now. Please try again in a moment." },
        { status: 503 }
      );
    }
    console.error("Chat AI request failed", error);
    return Response.json(
      { error: "AI service is temporarily unavailable. Please try again." },
      { status: 502 }
    );
  }
}
