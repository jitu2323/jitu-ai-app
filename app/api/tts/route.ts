import { rateLimit } from "../../../lib/limit";

const MODEL = process.env.GEMINI_TTS_MODEL ?? "gemini-3.8-flash-lite-tts";
const VOICE = "Kore";

function wrapWav(pcm: Buffer, rate: number): Buffer {
  const h = Buffer.alloc(44);
  h.write("RIFF", 0);
  h.writeUInt32LE(36 + pcm.length, 4);
  h.write("WAVE", 8);
  h.write("fmt ", 12);
  h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20);
  h.writeUInt16LE(1, 22);
  h.writeUInt32LE(rate, 24);
  h.writeUInt32LE(rate * 2, 28);
  h.writeUInt16LE(2, 32);
  h.writeUInt16LE(16, 34);
  h.write("data", 36);
  h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}

function callGemini(apiKey: string, text: string, voiceConfig: object) {
  return fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text }] }],
        generationConfig: {
          responseModalities: ["AUDIO"],
          speechConfig: { voiceConfig },
        },
      }),
    }
  );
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

  let res = await callGemini(apiKey, text, { voice: VOICE });
  if (res.status === 400) {
    res = await callGemini(apiKey, text, {
      prebuiltVoiceConfig: { voiceName: VOICE },
    });
  }

  if (!res.ok) {
    const detail = (await res.text()).slice(0, 300);
    console.error("Gemini TTS error:", res.status, detail);
    return Response.json(
      { error: "Voice service error (" + res.status + "): " + detail },
      { status: 502 }
    );
  }

  const data = await res.json();
  const parts: { inlineData?: { data?: string; mimeType?: string } }[] =
    data?.candidates?.[0]?.content?.parts ?? [];
  const inline = parts.find((p) => p.inlineData?.data)?.inlineData;
  if (!inline?.data) {
    return Response.json({ error: "No audio came back" }, { status: 502 });
  }

  let audio: Buffer = Buffer.from(inline.data, "base64");
  if (audio.subarray(0, 4).toString("ascii") !== "RIFF") {
    const m = /rate=(\d+)/.exec(inline.mimeType ?? "");
    audio = wrapWav(audio, m ? Number(m[1]) : 24000);
  }

  return Response.json({ audio: audio.toString("base64") });
}