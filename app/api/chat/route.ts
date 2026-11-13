import { rateLimit, rateLimitResponse } from "../../../lib/limit";
import { generateGeminiContent, isConfiguredGeminiModel } from "../../../lib/gemini";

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
  const limit = await rateLimit(request, "chat", 40, 10 * 60 * 1000);
  if (!limit.allowed) return rateLimitResponse(limit, "Too many requests. Please wait a few minutes.");

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return Response.json({ error: "AI is not configured on the server." }, { status: 503 });
  }

  let messages: unknown;
  let preferredModel: string | undefined;
  try {
    const body = await request.json();
    messages = body.messages;
    if (body.model !== undefined) {
      if (typeof body.model !== "string" || !isConfiguredGeminiModel(body.model)) {
        return Response.json({ error: "That AI model is not available for this workspace." }, { status: 400 });
      }
      preferredModel = body.model;
    }
  } catch {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  if (!isValid(messages)) {
    return Response.json({ error: "Invalid messages" }, { status: 400 });
  }

  try {
    const data = await generateGeminiContent({
      apiKey,
      systemInstruction: SYSTEM_PROMPT,
      preferredModel,
      contents: messages.map((m) => ({
        role: m.role,
        parts: [{ text: m.text }],
      })),
    });
    const parts: { text?: string }[] = data?.candidates?.[0]?.content?.parts ?? [];
    const reply = parts.map((p) => p.text ?? "").join("");

    if (!reply) {
      console.error("Gemini chat returned no text", {
        finishReason: data?.candidates?.[0]?.finishReason,
        promptFeedback: data?.promptFeedback,
      });
      return Response.json(
        { error: "AI could not produce a reply. Please rephrase and try again." },
        { status: 502 }
      );
    }

    return Response.json({ reply, model: data.usedModel });
  } catch (error) {
    const code = error instanceof Error ? error.message : "AI_UNAVAILABLE";
    if (code === "AI_TIMEOUT") {
      return Response.json(
        { error: "AI response took too long. Please try again." },
        { status: 504 }
      );
    }
    if (code === "AI_QUOTA_EXHAUSTED") {
      return Response.json(
        { error: "The Gemini API quota for this model is exhausted. Try again after the quota resets or adjust the API project's quota and billing." },
        { status: 429 }
      );
    }
    if (code === "AI_BUSY") {
      return Response.json(
        { error: "AI is temporarily busy. Please try again in a moment." },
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
