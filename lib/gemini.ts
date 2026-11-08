type GeminiContent = {
  role: "user" | "model";
  parts: Array<Record<string, unknown>>;
};

type GenerateOptions = {
  apiKey: string;
  contents: GeminiContent[];
  systemInstruction: string;
};

const REQUEST_TIMEOUT_MS = 18_000;
const TRANSIENT_STATUSES = new Set([429, 500, 502, 503, 504]);

/**
 * Use the configured primary model, then a genuinely separate stable fallback
 * when Gemini is overloaded, unavailable, or times out. Never expose API keys
 * to the client.
 *
 * gemini-3.7-flash is intentionally not the default fallback: Google routes
 * requests for it to gemini-3.8-flash, so it does not provide model diversity.
 */
export async function generateGeminiContent({
  apiKey,
  contents,
  systemInstruction,
}: GenerateOptions): Promise<any> {
  const primary = process.env.GEMINI_MODEL || "gemini-3.8-flash";
  const fallback =
    process.env.GEMINI_FALLBACK_MODEL || "gemini-3.5-flash-lite";
  const models = [...new Set([primary, fallback])];
  let lastError: Error = new Error("AI_UNAVAILABLE");

  for (let index = 0; index < models.length; index += 1) {
    const model = models[index];
    try {
      const response = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models/" +
          encodeURIComponent(model) +
          ":generateContent",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey,
          },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemInstruction }] },
            contents,
          }),
          cache: "no-store",
          signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        }
      );

      if (response.ok) {
        return await response.json();
      }

      const detail = (await response.text()).slice(0, 700);
      console.error("Gemini model request failed", {
        model,
        status: response.status,
        fallbackAttempt: index > 0,
        detail,
      });

      if (TRANSIENT_STATUSES.has(response.status)) {
        lastError = new Error(
          response.status === 429 ? "AI_BUSY" : "AI_UNAVAILABLE"
        );
        if (index < models.length - 1) {
          console.warn("Gemini model unavailable; trying next fallback", {
            failedModel: model,
            nextModel: models[index + 1],
            status: response.status,
          });
          continue;
        }
        throw lastError;
      }

      throw new Error("AI_UPSTREAM_ERROR");
    } catch (error) {
      lastError =
        error instanceof Error && error.name === "TimeoutError"
          ? new Error("AI_TIMEOUT")
          : error instanceof Error
            ? error
            : new Error("AI_UNAVAILABLE");

      const canFallback =
        index < models.length - 1 &&
        (lastError.message === "AI_TIMEOUT" ||
          lastError.message === "AI_UNAVAILABLE" ||
          lastError.message === "AI_BUSY");

      if (canFallback) {
        console.warn("Gemini model request failed; trying next fallback", {
          failedModel: model,
          nextModel: models[index + 1],
          reason: lastError.message,
        });
        continue;
      }
      throw lastError;
    }
  }

  throw lastError;
}
