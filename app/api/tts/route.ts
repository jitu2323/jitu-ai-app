import { rateLimit } from "../../../lib/limit";

const PRIMARY_MODEL = process.env.GEMINI_TTS_MODEL ?? "gemini-3.8-flash-tts";
const FALLBACK_MODEL = "gemini-3.8-flash-lite-tts";
const VOICE = "Kore";
const TIMEOUT_MS = 20_000;
const SAMPLE_RATE = 24_000;

type AudioResult = { data: string; mimeType: string };
type GeminiTtsResponse = {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        inlineData?: { data?: unknown };
        inline_data?: { data?: unknown };
      }>;
    };
  }>;
};

function pcmToWavBase64(pcmBase64: string): AudioResult {
  const pcm = Buffer.from(pcmBase64, "base64");
  const channels = 1;
  const bitsPerSample = 16;
  const blockAlign = channels * (bitsPerSample / 8);
  const byteRate = SAMPLE_RATE * blockAlign;
  const header = Buffer.alloc(44);

  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(SAMPLE_RATE, 24);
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

function extractAudio(response: unknown): AudioResult | null {
  if (!response || typeof response !== "object") return null;
  const payload = response as GeminiTtsResponse;
  const candidates = Array.isArray(payload.candidates) ? payload.candidates : [];
  for (const candidate of candidates) {
    const parts = Array.isArray(candidate?.content?.parts) ? candidate.content.parts : [];
    for (const part of parts) {
      const inlineData = part?.inlineData ?? part?.inline_data;
      if (typeof inlineData?.data === "string" && inlineData.data.length > 0) {
        // Gemini TTS returns 24 kHz, mono, 16-bit PCM. Wrap it in WAV so
        // browser decodeAudioData can play it consistently.
        return pcmToWavBase64(inlineData.data);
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
      response = await fetch(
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
            contents: [{
              parts: [{
                text: "Speak clearly, naturally and conversationally. Use a calm, friendly Bangladeshi Bangla delivery when the transcript is Bangla.\n\n" + text,
              }],
            }],
            generationConfig: {
              responseModalities: ["AUDIO"],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: VOICE },
                },
              },
            },
          }),
          cache: "no-store",
          signal: AbortSignal.timeout(TIMEOUT_MS),
        }
      );
    } catch (error) {
      lastFailure = error instanceof Error && error.name === "TimeoutError"
        ? new Error("TTS_TIMEOUT")
        : new Error("TTS_UNAVAILABLE");
      console.warn("Gemini TTS request failed; considering fallback", {
        model,
        fallbackAvailable: index < models.length - 1,
        reason: lastFailure.message,
      });
      if (index < models.length - 1) continue;
      throw lastFailure;
    }

    if (response.ok) {
      const result = extractAudio(await response.json());
      if (result) return result;
      lastFailure = new Error("TTS_NO_AUDIO");
      console.error("Gemini TTS response contained no inline audio", { model });
      if (index < models.length - 1) continue;
      throw lastFailure;
    }

    const detail = (await response.text()).slice(0, 400);
    console.error("Gemini TTS request failed", {
      model,
      status: response.status,
      fallbackAttempt: index > 0,
      detail,
    });
    lastFailure = new Error(
      response.status === 429 || response.status === 503
        ? "TTS_BUSY"
        : "TTS_UPSTREAM_ERROR"
    );

    const retryable = [400, 404, 429, 500, 502, 503, 504].includes(response.status);
    if (index < models.length - 1 && retryable) continue;
    throw lastFailure;
  }

  throw lastFailure;
}

export async function POST(request: Request) {
  if (!rateLimit(request, "tts", 20, 10 * 60 * 1000)) {
    return Response.json(
      { error: "Too many voice requests. Please wait a few minutes." },
      { status: 429 }
    );
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return Response.json({ error: "Missing GEMINI_API_KEY" }, { status: 500 });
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
    // Match the chat client contract: it reads the base64 payload from data.audio.
    return Response.json({ audio: audio.data, mimeType: audio.mimeType });
  } catch (error) {
    const code = error instanceof Error ? error.message : "TTS_UNAVAILABLE";
    if (code === "TTS_TIMEOUT") {
      return Response.json({ error: "Voice generation took too long. Please try again." }, { status: 504 });
    }
    if (code === "TTS_BUSY") {
      return Response.json({ error: "Voice service is busy. Please try again in a moment." }, { status: 503 });
    }
    console.error("Gemini TTS failed", { code });
    return Response.json({ error: "Voice service is temporarily unavailable." }, { status: 502 });
  }
}
