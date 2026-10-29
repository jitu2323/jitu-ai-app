import { rateLimit } from "../../../lib/limit";

const MODEL = process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite";
const MAX_IMAGE_CHARS = 2500000;

const SYSTEM_PROMPT =
  "You are JITU AI, a helpful assistant for small shop owners in Bangladesh. " +
  "Look at the photo and follow the request. " +
  "Reply in the language the request asks for. " +
  "Do not guess or invent prices. " +
  "Do not identify real people from their faces. " +
  "If the photo shows an ID card, a bank card or other private information, do not read it out and say so politely. " +
  "Keep the answer short and practical.";

export async function POST(request: Request) {
  if (!rateLimit(request, "vision", 15, 10 * 60 * 1000)) {
    return Response.json(
      { error: "Too many photo requests. Please wait a few minutes." },
      { status: 429 }
    );
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return Response.json({ error: "Missing GEMINI_API_KEY" }, { status: 500 });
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
    return Response.json({ error: "The photo is too large" }, { status: 400 });
  }
  if (!/^[A-Za-z0-9+/=]+$/.test(image)) {
    return Response.json({ error: "Invalid photo" }, { status: 400 });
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
        contents: [
          {
            role: "user",
            parts: [
              { inlineData: { mimeType: "image/jpeg", data: image } },
              { text: prompt },
            ],
          },
        ],
      }),
    }
  );

  if (!res.ok) {
    console.error("Gemini vision error:", res.status, await res.text());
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