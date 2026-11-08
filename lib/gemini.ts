type GeminiContent = {
  role: "user" | "model";
  parts: Array<Record<string, unknown>>;
};

type GeminiResponse = {
  candidates?: Array<{
    content?: { parts?: Array<{ text?: string }> };
    finishReason?: string;
  }>;
  promptFeedback?: unknown;
};

type GenerateOptions = {
  apiKey: string;
  contents: GeminiContent[];
  systemInstruction: string;
};

const REQUEST_TIMEOUT_MS = 18_000;
const TRANSIENT_STATUSES = new Set([429, 500, 502, 503, 504]);

/**
 * Rotate across distinct supported model families when a model is throttled
 * or unavailable. Keep the fallback list on currently supported model IDs.
 */
export async function generateGeminiContent({
  apiKey,
  contents,
  systemInstruction,
}: GenerateOptions): Promise<GeminiResponse> {
  const primary = process.env.GEMINI_MODEL || "gemini-3.8-flash";
  const configuredFallback = process.env.GEMINI_FALLBACK_MODEL;
  const models = [
    ...new Set([
      primary,
      configuredFallback,
      "gemini-3.5-flash-lite",
      "gemini-3.1-flash-lite",
    ].filter((value): value is string => Boolean(value))),
  ];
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

      if (response.ok) return (await response.json()) as GeminiResponse;

      const detail = (await response.text()).slice(0, 500);
      console.error("Gemini model request failed", {
        model,
        status: response.status,
        fallbackAttempt: index > 0,
        detail,
      });

      if (TRANSIENT_STATUSES.has(response.status)) {
        lastError = new Error(response.status === 429 ? "AI_BUSY" : "AI_UNAVAILABLE");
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

      if ((response.status === 400 || response.status === 404) && index < models.length - 1) {
        lastError = new Error("AI_UNAVAILABLE");
        console.warn("Gemini model rejected; trying next fallback", {
          failedModel: model,
          nextModel: models[index + 1],
          status: response.status,
        });
        continue;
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
