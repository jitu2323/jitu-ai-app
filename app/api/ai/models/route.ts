import { rateLimit } from "../../../../lib/limit";
import { listAvailableGeminiModels } from "../../../../lib/gemini";

export async function GET(request: Request) {
  if (!rateLimit(request, "ai-model-list", 30, 10 * 60 * 1000)) {
    return Response.json({ error: "Too many model-list requests. Please wait." }, { status: 429 });
  }
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return Response.json({ error: "AI models are not configured on the server." }, { status: 503 });
  }
  try {
    const models = await listAvailableGeminiModels(apiKey);
    return Response.json({
      models,
      defaultModel: process.env.GEMINI_MODEL || "gemini-3.8-flash",
    }, { headers: { "Cache-Control": "private, max-age=300" } });
  } catch {
    return Response.json({ error: "Could not load the models available to this API key." }, { status: 503 });
  }
}
