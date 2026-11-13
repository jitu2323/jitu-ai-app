import { rateLimit, rateLimitResponse } from "../../../lib/limit";
import { generateGeminiContent } from "../../../lib/gemini";

const MAX_IMAGE_CHARS = 2_500_000;

const SYSTEM_PROMPT =
  "You are JITU AI, a helpful assistant for small shop owners in Bangladesh. " +
  "Look at the photo and follow the request. " +
  "Reply in the language the request asks for. " +
  "Do not guess or invent prices. " +
  "Do not identify real people from their faces. " +
  "If the photo shows an ID card, a bank card or other private information, do not read it out and say so politely. " +
  "Keep the answer short and practical.";

export async function POST(request: Request) {
  const limit = await rateLimit(request, "vision", 15, 10 * 60 * 1000);
  if (!limit.allowed) return rateLimitResponse(limit, "Too many photo requests. Please wait a few minutes.");

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return Response.json({ error: "AI is not configured on the server." }, { status: 503 });
  }

  let image = "";
  let prompt = "";
  try {
    const body = await request.json();
    image = typeof body.image === "string" ? body.image : "";
    prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
  } catch {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  if (!prompt || prompt.length > 1500) {
    return Response.json({ error: "Invalid request text" }, { status: 400 });
  }
  if (!image || image.length > MAX_IMAGE_CHARS) {
    return Response.json({ error: "The photo is too large. Choose a smaller image." }, { status: 400 });
  }
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(image)) {
    return Response.json({ error: "Invalid photo data. Please choose the photo again." }, { status: 400 });
  }

  try {
    const data = await generateGeminiContent({
      apiKey,
      systemInstruction: SYSTEM_PROMPT,
      contents: [
        {
          role: "user",
          parts: [
            { inlineData: { mimeType: "image/jpeg", data: image } },
            { text: prompt },
          ],
        },
      ],
    });

    const parts: { text?: string }[] = data?.candidates?.[0]?.content?.parts ?? [];
    const reply = parts.map((p) => p.text ?? "").join("");
    if (!reply) {
      console.error("Gemini vision returned no text", {
        finishReason: data?.candidates?.[0]?.finishReason,
        promptFeedback: data?.promptFeedback,
      });
      return Response.json(
        { error: "AI could not read this photo. Try a clearer, well-lit photo." },
        { status: 502 }
      );
    }

    return Response.json({ reply });
  } catch (error) {
    const code = error instanceof Error ? error.message : "AI_UNAVAILABLE";
    if (code === "AI_TIMEOUT") {
      return Response.json(
        { error: "Photo analysis took too long. Please try again." },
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
    console.error("Gemini vision request failed", error);
    return Response.json(
      { error: "Photo analysis is temporarily unavailable. Please try again." },
      { status: 502 }
    );
  }
}
