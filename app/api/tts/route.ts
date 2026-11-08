import { rateLimit } from "../../../lib/limit";

const MODEL = process.env.GEMINI_TTS_MODEL ?? "gemini-3.8-flash-tts";
const VOICE = "Kore";
const TIMEOUT_MS = 20_000;
const RETRYABLE_STATUSES = new Set([429, 500, 502, 503, 504]);

type AudioResult = { data: string; mimeType: string };

function extractAudio(interaction: any): AudioResult | null {
  // The REST API returns model output in steps[].content[]. The
  // output_audio convenience property belongs to the SDK, not raw REST JSON.
  const modelSteps = Array.isArray(interaction?.steps)
    ? interaction.steps.filter((step: any) => step?.type === "model_output")
    : [];

  for (const step of modelSteps) {
    const content = Array.isArray(step?.content) ? step.content : [];
    const audioBlock = content.find(
      (item: any) => item?.type === "audio" && typeof item?.data === "string"
    );
    if (audioBlock?.data) {
      return {
        data: audioBlock.data,
        mimeType:
          typeof audioBlock.mime_type === "string"
            ? audioBlock.mime_type
            : "audio/wav",
      };
    }
  }

  // Keep compatibility with older Interactions API responses and SDK-shaped
  // responses in case Google returns the convenience field.
  if (typeof interaction?.output_audio?.data === "string") {
    return {
      data: interaction.output_audio.data,
      mimeType:
        typeof interaction.output_audio.mime_type === "string"
          ? interaction.output_audio.mime_type
          : "audio/wav",
    };
  }

  const legacyAudio = Array.isArray(interaction?.outputs)
    ? interaction.outputs.find(
        (item: any) => item?.type === "audio" && typeof item?.data === "string"
      )
    : null;
  if (legacyAudio?.data) {
    return {
      data: legacyAudio.data,
      mimeType:
        typeof legacyAudio.mime_type === "string"
          ? legacyAudio.mime_type
          : "audio/wav",
    };
  }

  return null;
}

async function callGemini(apiKey: string, text: string) {
  const body = JSON.stringify({
    model: MODEL,
    input: [{
      type: "user_input",
      content: [{
        type: "text",
        text,
        annotations: [{
          type: "speech_metadata",
          style: "Speak clearly, naturally and conversationally. Use a calm, friendly Bangladeshi Bangla delivery when the transcript is Bangla.",
        }],
      }],
    }],
    response_format: { type: "audio" },
    generation_config: {
      speech_config: [{ voice: VOICE }],
    },
  });

  for (let attempt = 0; attempt < 2; attempt += 1) {
    let response: Response;
    try {
      response = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body,
        cache: "no-store",
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (error) {
      if (error instanceof Error && error.name === "TimeoutError") {
        throw new Error("TTS_TIMEOUT");
      }
      throw new Error("TTS_UNAVAILABLE");
    }

    if (response.ok) return response.json();

    const detail = (await response.text()).slice(0, 500);
    console.error("Gemini TTS request failed", {
      status: response.status,
      attempt: attempt + 1,
      detail,
    });

    if (attempt === 0 && RETRYABLE_STATUSES.has(response.status)) {
      await new Promise((resolve) => setTimeout(resolve, 500));
      continue;
    }
    throw new Error(response.status === 429 || response.status === 503 ? "TTS_BUSY" : "TTS_UPSTREAM_ERROR");
  }

  throw new Error("TTS_UNAVAILABLE");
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
    const interaction = await callGemini(apiKey, text);
    const audio = extractAudio(interaction);
    if (!audio) {
      // Log only structural metadata. Never log the spoken text or audio bytes.
      console.error("Gemini TTS response did not include an audio content block", {
        status: interaction?.status,
        stepTypes: Array.isArray(interaction?.steps)
          ? interaction.steps.map((step: any) => step?.type)
          : [],
        contentTypes: Array.isArray(interaction?.steps)
          ? interaction.steps.flatMap((step: any) =>
              Array.isArray(step?.content)
                ? step.content.map((item: any) => item?.type)
                : []
            )
          : [],
      });
      return Response.json({ error: "Voice service returned no audio. Please try again." }, { status: 502 });
    }
    return Response.json({ audio: audio.data, mimeType: audio.mimeType });
  } catch (error) {
    if (error instanceof Error && error.message === "TTS_TIMEOUT") {
      return Response.json({ error: "Voice generation took too long. Please try again." }, { status: 504 });
    }
    if (error instanceof Error && error.message === "TTS_BUSY") {
      return Response.json({ error: "Voice service is busy. Please try again in a moment." }, { status: 503 });
    }
    console.error("Gemini TTS failed", error);
    return Response.json({ error: "Voice service is temporarily unavailable." }, { status: 502 });
  }
}
