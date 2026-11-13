import { rateLimit, rateLimitResponse } from "../../../../lib/limit";
import { listAvailableGeminiModels } from "../../../../lib/gemini";

export async function GET(request: Request) {
  const limit = await rateLimit(request, "ai-model-list", 30, 10 * 60 * 1000);
  if (!limit.allowed) return rateLimitResponse(limit, "Too many model-list requests. Please wait.");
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
