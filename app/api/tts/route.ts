import { rateLimit, rateLimitResponse } from "../../../lib/limit";

const PRIMARY_MODEL = process.env.GEMINI_TTS_MODEL ?? "gemini-3.8-flash-tts";
const FALLBACK_MODEL = "gemini-3.8-flash-lite-tts";
const VOICE = "Kore";
const TIMEOUT_MS = 20_000;
const DEFAULT_SAMPLE_RATE = 24_000;

type AudioResult = { data: string; mimeType: string };
type AudioBlock = {
  type?: string;
  data?: unknown;
  mime_type?: unknown;
  mimeType?: unknown;
};
type InteractionResponse = {
  status?: string;
  steps?: Array<{ type?: string; content?: AudioBlock[] }>;
  output_audio?: AudioBlock;
  outputs?: AudioBlock[];
  candidates?: Array<{
    content?: {
      parts?: Array<{
        inlineData?: { data?: unknown; mimeType?: unknown };
        inline_data?: { data?: unknown; mime_type?: unknown };
      }>;
    };
  }>;
};

function pcmToWavBase64(pcmBase64: string, sampleRate: number): AudioResult {
  const pcm = Buffer.from(pcmBase64, "base64");
  const channels = 1;
  const bitsPerSample = 16;
  const blockAlign = channels * (bitsPerSample / 8);
  const byteRate = sampleRate * blockAlign;
  const header = Buffer.alloc(44);

  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write("data", 36);
  header.writeUInt32LE(pcm.length, 40);

  return {
    data: Buffer.concat([header, pcm]).toString("base64"),
    mimeType: "audio/wav",
  };
}

function normalizeAudio(data: string, mimeType: string): AudioResult {
  const normalizedMime = mimeType.toLowerCase();
  const bytes = Buffer.from(data, "base64");
  const isWav =
    bytes.length >= 12 &&
    bytes.toString("ascii", 0, 4) === "RIFF" &&
    bytes.toString("ascii", 8, 12) === "WAVE";
  if (normalizedMime.includes("wav") || isWav) {
    return { data, mimeType: "audio/wav" };
  }

  const sampleRateMatch = normalizedMime.match(/(?:rate|sample_rate)=(\d+)/);
  const sampleRate = sampleRateMatch
    ? Number(sampleRateMatch[1])
    : DEFAULT_SAMPLE_RATE;

  // Gemini TTS may return raw 16-bit PCM (audio/L16). The chat player uses
  // decodeAudioData, so wrap raw PCM in a WAV container before returning it.
  if (normalizedMime.includes("l16") || normalizedMime.includes("pcm") || !mimeType) {
    return pcmToWavBase64(data, sampleRate);
  }

  return { data, mimeType };
}

function extractAudio(response: InteractionResponse): AudioResult | null {
  const modelOutputs = Array.isArray(response.steps)
    ? response.steps.filter((step) => step?.type === "model_output")
    : [];

  for (const step of modelOutputs) {
    const block = step.content?.find(
      (item) => item?.type === "audio" && typeof item.data === "string" && item.data.length > 0
    );
    if (block && typeof block.data === "string") {
      const mimeType = typeof block.mime_type === "string"
        ? block.mime_type
        : typeof block.mimeType === "string"
          ? block.mimeType
          : "";
      return normalizeAudio(block.data, mimeType);
    }
  }

  const convenience = response.output_audio;
  if (typeof convenience?.data === "string" && convenience.data.length > 0) {
    const mimeType = typeof convenience.mime_type === "string"
      ? convenience.mime_type
      : typeof convenience.mimeType === "string"
        ? convenience.mimeType
        : "";
    return normalizeAudio(convenience.data, mimeType);
  }

  const legacy = Array.isArray(response.outputs)
    ? response.outputs.find(
        (item) => item?.type === "audio" && typeof item.data === "string" && item.data.length > 0
      )
    : undefined;
  if (legacy && typeof legacy.data === "string") {
    const mimeType = typeof legacy.mime_type === "string"
      ? legacy.mime_type
      : typeof legacy.mimeType === "string"
        ? legacy.mimeType
        : "";
    return normalizeAudio(legacy.data, mimeType);
  }

  // Compatibility for Gemini generateContent-shaped responses.
  for (const candidate of response.candidates ?? []) {
    for (const part of candidate.content?.parts ?? []) {
      const inline = (part.inlineData ?? part.inline_data) as
        | { data?: unknown; mimeType?: unknown; mime_type?: unknown }
        | undefined;
      if (typeof inline?.data === "string" && inline.data.length > 0) {
        const mimeType = typeof inline.mimeType === "string"
          ? inline.mimeType
          : typeof inline.mime_type === "string"
            ? inline.mime_type
            : "";
        return normalizeAudio(inline.data, mimeType);
      }
    }
  }

  return null;
}

async function callGemini(apiKey: string, text: string): Promise<AudioResult> {
  const models = [...new Set([PRIMARY_MODEL, FALLBACK_MODEL])];
  let lastFailure: Error = new Error("TTS_UNAVAILABLE");

  for (let index = 0; index < models.length; index += 1) {
    const model = models[index];
    let response: Response;

    try {
      response = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          model,
          input: [{
            type: "user_input",
            content: [{
              type: "text",
              text,
              annotations: [{
                type: "speech_metadata",
                style: "Speak clearly and naturally, with a calm, friendly Bangladeshi Bangla delivery when the text is Bangla. Keep pronunciation crisp and conversational.",
              }],
            }],
          }],
          response_format: { type: "audio" },
          generation_config: {
            speech_config: [{ voice: VOICE }],
          },
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (error) {
      lastFailure = error instanceof Error && error.name === "TimeoutError"
        ? new Error("TTS_TIMEOUT")
        : new Error("TTS_UNAVAILABLE");
      if (index < models.length - 1) {
        console.warn("Gemini TTS transport failed; trying fallback model", {
          model,
          reason: lastFailure.message,
        });
        continue;
      }
      throw lastFailure;
    }

    if (response.ok) {
      let payload: InteractionResponse;
      try {
        payload = await response.json() as InteractionResponse;
      } catch {
        lastFailure = new Error("TTS_INVALID_RESPONSE");
        console.error("Gemini TTS response was not valid JSON", { model });
        if (index < models.length - 1) continue;
        throw lastFailure;
      }

      const audio = extractAudio(payload);
      if (audio) return audio;

      lastFailure = new Error("TTS_NO_AUDIO");
      console.error("Gemini TTS response contained no supported audio block", {
        model,
        status: payload.status,
        stepTypes: payload.steps?.map((step) => step.type) ?? [],
      });
      if (index < models.length - 1) continue;
      throw lastFailure;
    }

    const status = response.status;
    // Read and discard the provider body; never log request text or credentials.
    await response.text();
    lastFailure = new Error(
      status === 429 || status === 503 ? "TTS_BUSY" : "TTS_UNAVAILABLE"
    );
    const retryable = [400, 404, 429, 500, 502, 503, 504].includes(status);

    console.error("Gemini TTS provider request failed", {
      model,
      status,
      fallbackAttempt: index > 0,
    });

    if (index < models.length - 1 && retryable) continue;
    throw status === 429 || status === 503
      ? new Error("TTS_BUSY")
      : new Error("TTS_UPSTREAM_ERROR");
  }

  throw lastFailure;
}

export async function POST(request: Request) {
  const limit = await rateLimit(request, "tts", 20, 10 * 60 * 1000);
  if (!limit.allowed) return rateLimitResponse(limit, "Too many voice requests. Please wait a few minutes.");

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return Response.json({ error: "Voice service is not configured on the server." }, { status: 503 });
  }

  let text = "";
  try {
    const body = await request.json();
    text = typeof body.text === "string" ? body.text.trim() : "";
  } catch {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  if (!text || text.length > 1500) {
    return Response.json({ error: "Invalid text" }, { status: 400 });
  }

  try {
    const audio = await callGemini(apiKey, text);
    // Keep this contract aligned with app/chat/page.tsx (data.audio).
    return Response.json({ audio: audio.data, mimeType: audio.mimeType });
  } catch (error) {
    const code = error instanceof Error ? error.message : "TTS_UNAVAILABLE";
    if (code === "TTS_TIMEOUT") {
      return Response.json({ error: "Voice generation took too long. Please try again." }, { status: 504 });
    }
    if (code === "TTS_BUSY") {
      return Response.json({ error: "Voice service is busy or its quota is exhausted. Please try again later." }, { status: 503 });
    }
    console.error("Gemini TTS failed", { code });
    return Response.json({ error: "Voice service is temporarily unavailable." }, { status: 502 });
  }
}
