type GeminiContent = {
  role: "user" | "model";
  parts: Array<Record<string, unknown>>;
};

type GeminiResponse = {
  usedModel?: string;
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
  preferredModel?: string;
};

export type AvailableGeminiModel = {
  id: string;
  displayName: string;
  description: string;
};

export function getConfiguredGeminiModelIds(): string[] {
  return [...new Set([
    process.env.GEMINI_MODEL || "gemini-3.8-flash",
    process.env.GEMINI_FALLBACK_MODEL,
    "gemini-3.5-flash-lite",
    "gemini-3.1-flash-lite",
  ].filter((value): value is string => Boolean(value)))];
}

export function isConfiguredGeminiModel(model: string): boolean {
  return getConfiguredGeminiModelIds().includes(model);
}

/** Discover only configured text-generation models exposed by this API key. */
export async function listAvailableGeminiModels(apiKey: string): Promise<AvailableGeminiModel[]> {
  const candidates = getConfiguredGeminiModelIds();
  const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=100", {
    method: "GET",
    headers: { "x-goog-api-key": apiKey },
    cache: "no-store",
    signal: AbortSignal.timeout(8_000),
  });
  if (!response.ok) throw new Error("MODEL_DISCOVERY_FAILED");
  const payload = await response.json() as {
    models?: Array<{ name?: string; baseModelId?: string; displayName?: string; description?: string; supportedGenerationMethods?: string[] }>;
  };
  const supported = new Map<string, AvailableGeminiModel>();
  for (const model of payload.models ?? []) {
    const id = model.baseModelId || model.name?.split("/").pop() || "";
    if (!id || !candidates.includes(id) || !model.supportedGenerationMethods?.includes("generateContent")) continue;
    supported.set(id, {
      id,
      displayName: model.displayName || id.replace(/^gemini-/, "Gemini ").replace(/-/g, " "),
      description: model.description || "Gemini text generation model",
    });
  }
  return candidates.filter((id) => supported.has(id)).map((id) => supported.get(id)!);
}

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
  preferredModel,
}: GenerateOptions): Promise<GeminiResponse> {
  const primary = process.env.GEMINI_MODEL || "gemini-3.8-flash";
  const configuredFallback = process.env.GEMINI_FALLBACK_MODEL;
  const configuredModels = getConfiguredGeminiModelIds();
  const selected = preferredModel && configuredModels.includes(preferredModel) ? preferredModel : primary;
  const models = [
    ...new Set([selected, primary, configuredFallback, "gemini-3.5-flash-lite", "gemini-3.1-flash-lite"]
      .filter((value): value is string => Boolean(value))),
  ];
  let lastError: Error = new Error("AI_UNAVAILABLE");
  let quotaExceededDuringFallback = false;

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

      if (response.ok) return { ...((await response.json()) as GeminiResponse), usedModel: model };

      const detail = (await response.text()).slice(0, 500);
      let providerMessage = "";
      let providerStatus = "";
      try {
        const parsed = JSON.parse(detail);
        providerMessage = String(parsed?.error?.message ?? "");
        providerStatus = String(parsed?.error?.status ?? "");
      } catch {
        providerMessage = detail;
      }
      const quotaExceeded =
        response.status === 429 &&
        (providerStatus === "RESOURCE_EXHAUSTED" ||
          /quota|limit[^.]*exceeded|resource_exhausted/i.test(providerMessage));

      console.error("Gemini model request failed", {
        model,
        status: response.status,
        fallbackAttempt: index > 0,
        providerStatus,
        quotaExceeded,
      });

      if (TRANSIENT_STATUSES.has(response.status)) {
        quotaExceededDuringFallback ||= quotaExceeded;
        lastError = new Error(
          quotaExceeded ? "AI_QUOTA_EXHAUSTED" : response.status === 429 ? "AI_BUSY" : "AI_UNAVAILABLE"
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
          lastError.message === "AI_BUSY" ||
          lastError.message === "AI_QUOTA_EXHAUSTED");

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

  if (
    quotaExceededDuringFallback &&
    ["AI_UNAVAILABLE", "AI_BUSY", "AI_QUOTA_EXHAUSTED"].includes(lastError.message)
  ) {
    throw new Error("AI_QUOTA_EXHAUSTED");
  }
  throw lastError;
}
