import { rateLimit } from "../../../lib/limit";

const MODEL = process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite";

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

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: messages.map((m) => ({
          role: m.role,
          parts: [{ text: m.text }],
        })),
      }),
    }
  );

  if (!res.ok) {
    console.error("Gemini error:", res.status, await res.text());
    return Response.json(
      { error: "AI service error. Please try again." },
      { status: 502 }
    );
  }

  const data = await res.json();
  const parts: { text?: string }[] = data?.candidates?.[0]?.content?.parts ?? [];
  const reply = parts.map((p) => p.text ?? "").join("");

  if (!reply) {
    return Response.json({ error: "Empty reply" }, { status: 502 });
  }

  return Response.json({ reply });
}