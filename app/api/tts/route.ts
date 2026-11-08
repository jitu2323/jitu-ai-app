import { rateLimit } from "../../../lib/limit";

const PRIMARY_MODEL = process.env.GEMINI_TTS_MODEL ?? "gemini-3.8-flash-tts";
const FALLBACK_MODEL = "gemini-3.8-flash-lite-tts";
const VOICE = "Kore";
const TIMEOUT_MS = 20_000;

type AudioResult = { data: string; mimeType: string };

function extractAudio(interaction: any): AudioResult | null {
  // REST responses may expose the audio block in steps[].content[].
  const steps = Array.isArray(interaction?.steps) ? interaction.steps : [];
  for (const step of steps) {
    const content = Array.isArray(step?.content) ? step.content : [];
    const block = content.find(
      (item: any) => item?.type === "audio" && typeof item?.data === "string" && item.data.length > 0
    );
    if (block) {
      return {
        data: block.data,
        mimeType: typeof block.mime_type === "string" && block.mime_type.startsWith("audio/")
          ? block.mime_type
          : "audio/wav",
      };
    }
  }

  // SDK convenience shape and older REST response compatibility.
  const outputAudio = interaction?.output_audio;
  if (typeof outputAudio?.data === "string" && outputAudio.data.length > 0) {
    return {
      data: outputAudio.data,
      mimeType: typeof outputAudio.mime_type === "string" && outputAudio.mime_type.startsWith("audio/")
        ? outputAudio.mime_type
        : "audio/wav",
    };
  }

  const legacy = Array.isArray(interaction?.outputs)
    ? interaction.outputs.find(
        (item: any) => item?.type === "audio" && typeof item?.data === "string" && item.data.length > 0
      )
    : null;
  if (legacy) {
    return {
      data: legacy.data,
      mimeType: typeof legacy.mime_type === "string" && legacy.mime_type.startsWith("audio/")
        ? legacy.mime_type
        : "audio/wav",
    };
  }

  return null;
}

async function callGemini(apiKey: string, text: string) {
  const models = [...new Set([PRIMARY_MODEL, FALLBACK_MODEL])];
  let lastFailure: Error = new Error("TTS_UNAVAILABLE");

  for (let index = 0; index < models.length; index += 1) {
    const model = models[index];
    const body = JSON.stringify({
      model,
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
      response_format: { type: "audio", mime_type: "audio/wav" },
      generation_config: {
        speech_config: [{ voice: VOICE }],
      },
    });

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
      lastFailure = error instanceof Error && error.name === "TimeoutError"
        ? new Error("TTS_TIMEOUT")
        : new Error("TTS_UNAVAILABLE");
      console.warn("Gemini TTS model request failed; considering fallback", {
        model,
        fallbackAvailable: index < models.length - 1,
        reason: lastFailure.message,
      });
      if (index < models.length - 1) continue;
      throw lastFailure;
    }

    if (response.ok) {
      const interaction = await response.json();
      if (extractAudio(interaction)) return interaction;
      console.error("Gemini TTS response had no audio block", {
        model,
        stepTypes: Array.isArray(interaction?.steps)
          ? interaction.steps.map((step: any) => step?.type)
          : [],
        contentTypes: Array.isArray(interaction?.steps)
          ? interaction.steps.flatMap((step: any) =>
              Array.isArray(step?.content) ? step.content.map((item: any) => item?.type) : []
            )
          : [],
      });
      lastFailure = new Error("TTS_NO_AUDIO");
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
    lastFailure = new Error(response.status === 429 || response.status === 503
      ? "TTS_BUSY"
      : "TTS_UPSTREAM_ERROR");
    if (index < models.length - 1 && (response.status === 429 || response.status === 500 ||
        response.status === 502 || response.status === 503 || response.status === 504 ||
        response.status === 400 || response.status === 404)) {
      continue;
    }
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
    const interaction = await callGemini(apiKey, text);
    const audio = extractAudio(interaction);
    if (!audio) {
      return Response.json(
        { error: "Voice service returned no audio. Please try again." },
        { status: 502 }
      );
    }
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
