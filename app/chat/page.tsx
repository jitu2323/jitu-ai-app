"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */

import { useEffect, useRef, useState } from "react";
import ModernFlowMark from "../../components/brand/ModernFlowMark";

type Message = { role: "user" | "model"; text: string };
type AiModel = { id: string; displayName: string; description: string };

function toHistory(list: Message[]): Message[] {
  let recent = list
    .slice(-18)
    .map((m) => ({ role: m.role, text: m.text.slice(0, 3900) }));
  while (recent.length > 0 && recent[0].role !== "user") {
    recent = recent.slice(1);
  }
  return recent;
}

function cleanForSpeech(text: string): string {
  const t = text.replace(/[*_#`>~]/g, " ").replace(/\s+/g, " ").trim();
  if (t.length <= 1200) return t;
  const cut = t.slice(0, 1200);
  const end = Math.max(
    cut.lastIndexOf("."),
    cut.lastIndexOf("?"),
    cut.lastIndexOf("!"),
    cut.lastIndexOf("\u0964")
  );
  return end > 400 ? cut.slice(0, end + 1) : cut;
}

export default function Chat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [lang, setLang] = useState("bn-BD");
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [readAloud, setReadAloud] = useState(false);
  const [autoSend, setAutoSend] = useState(true);
  const [useGemini, setUseGemini] = useState(true);
  const [availableModels, setAvailableModels] = useState<AiModel[]>([]);
  const [selectedModel, setSelectedModel] = useState("");
  const [actualModel, setActualModel] = useState("");
  const [modelsLoading, setModelsLoading] = useState(true);
  const [modelsUnavailable, setModelsUnavailable] = useState(false);

  const recRef = useRef<any>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const transcriptRef = useRef("");
  const messagesRef = useRef<Message[]>([]);
  const loadingRef = useRef(false);
  const settingsRef = useRef({
    lang: "bn-BD",
    readAloud: false,
    autoSend: true,
    useGemini: true,
  });

  useEffect(() => {
    settingsRef.current = { lang, readAloud, autoSend, useGemini };
  }, [lang, readAloud, autoSend, useGemini]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/ai/models", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Model list unavailable");
        return response.json();
      })
      .then((data) => {
        if (cancelled || !Array.isArray(data.models)) return;
        const rawModels = data.models as unknown[];
        const models: AiModel[] = rawModels.filter((model: unknown): model is AiModel =>
          Boolean(model && typeof model === "object" &&
            typeof (model as AiModel).id === "string" &&
            typeof (model as AiModel).displayName === "string")
        );
        setAvailableModels(models);
        const initial = models.find((model) => model.id === data.defaultModel)?.id || models[0]?.id || "";
        setSelectedModel(initial);
      })
      .catch(() => {
        if (!cancelled) {
          setAvailableModels([]);
          setModelsUnavailable(true);
        }
      })
      .finally(() => {
        if (!cancelled) setModelsLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    const synth = window.speechSynthesis;
    synth.getVoices();
    const reload = () => {
      synth.getVoices();
    };
    synth.addEventListener("voiceschanged", reload);
    return () => {
      synth.removeEventListener("voiceschanged", reload);
      synth.cancel();
      try { sourceRef.current?.stop(); } catch {}
      void audioContextRef.current?.close();
      recRef.current?.abort?.();
    };
  }, []);

  function stopAllAudio() {
    try { sourceRef.current?.stop(); } catch {}
    sourceRef.current = null;
    void audioContextRef.current?.close();
    audioContextRef.current = null;
    window.speechSynthesis?.cancel();
    setSpeaking(false);
  }

  function browserSpeak(clean: string) {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    const synth = window.speechSynthesis;
    const prefix = settingsRef.current.lang.slice(0, 2).toLowerCase();
    const voice = synth
      .getVoices()
      .find((v) => v.lang.toLowerCase().startsWith(prefix));
    if (!voice) {
      setNotice(
        (prev) =>
          (prev ? prev + " " : "") +
          "This device has no voice for this language, so the reply is not read aloud."
      );
      return;
    }
    synth.cancel();
    const u = new SpeechSynthesisUtterance(clean);
    u.voice = voice;
    u.lang = voice.lang;
    u.onstart = () => setSpeaking(true);
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    synth.speak(u);
  }

  async function speak(text: string) {
    const clean = cleanForSpeech(text);
    if (!clean) return;
    setNotice("");
    stopAllAudio();

    if (settingsRef.current.useGemini) {
      let context: AudioContext | null = null;
      try {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        if (!AudioContextClass) throw new Error("Web Audio is not supported in this browser.");
        // Unlock audio synchronously from the user's button click before fetching.
        context = new AudioContextClass();
        audioContextRef.current = context;
        const resumePromise = context.resume();

        setSpeaking(true);
        const res = await fetch("/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: clean }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Voice error");
        if (typeof data.audio !== "string" || !data.audio) throw new Error("Voice service returned empty audio.");

        const binary = window.atob(data.audio);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
        const audioBuffer = await context.decodeAudioData(bytes.buffer as ArrayBuffer);
        await resumePromise;

        const source = context.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(context.destination);
        source.onended = () => {
          setSpeaking(false);
          sourceRef.current = null;
          void context?.close();
          if (audioContextRef.current === context) audioContextRef.current = null;
        };
        sourceRef.current = source;
        source.start(0);
        return;
      } catch (e: any) {
        setSpeaking(false);
        if (context) void context.close();
        if (audioContextRef.current === context) audioContextRef.current = null;
        setNotice("Gemini voice did not play: " + String(e?.message ?? e).slice(0, 220) + " Tap Read aloud to try again.");
      }
    }
    browserSpeak(clean);
  }

  async function sendText(raw: string) {
    const text = raw.trim();
    if (!text || loadingRef.current) return;

    const next: Message[] = [...messagesRef.current, { role: "user", text }];
    messagesRef.current = next;
    setMessages(next);
    setInput("");
    setError("");
    loadingRef.current = true;
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: toHistory(next), model: selectedModel || undefined }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Something went wrong.");
      } else {
        const reply = String(data.reply);
        if (typeof data.model === "string") setActualModel(data.model);
        const after: Message[] = [...next, { role: "model", text: reply }];
        messagesRef.current = after;
        setMessages(after);
        if (settingsRef.current.readAloud) speak(reply);
      }
    } catch {
      setError("Could not reach the server.");
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  }

  function startListening() {
    const SR =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;
    if (!SR) {
      setError(
        "Voice input does not work in this browser. Please use Chrome or Edge."
      );
      return;
    }
    stopAllAudio();
    setError("");
    setNotice("");
    transcriptRef.current = "";

    const rec = new SR();
    rec.lang = settingsRef.current.lang;
    rec.interimResults = true;
    rec.continuous = false;
    rec.onresult = (e: any) => {
      let t = "";
      for (let i = 0; i < e.results.length; i++) {
        t += e.results[i][0].transcript;
      }
      transcriptRef.current = t;
      setInput(t);
    };
    rec.onerror = (e: any) => {
      const msg =
        e.error === "not-allowed"
          ? "The microphone is blocked. Allow the microphone for this site in the browser."
          : e.error === "no-speech"
          ? "I did not hear anything. Please try again."
          : "Voice error: " + e.error;
      setError(msg);
      setListening(false);
    };
    rec.onend = () => {
      setListening(false);
      const t = transcriptRef.current.trim();
      if (t && settingsRef.current.autoSend) sendText(t);
    };
    recRef.current = rec;
    setListening(true);
    try {
      rec.start();
    } catch {
      setListening(false);
    }
  }

  function stopListening() {
    recRef.current?.stop?.();
  }

  const checkStyle = { accentColor: "#f59e0b" };

  return (
    <main className="jitu-chat-shell mx-auto flex min-h-screen max-w-4xl flex-col gap-5 p-4 md:p-7">
      <header className="chat-workspace-header">
        <div className="chat-brand-lockup"><ModernFlowMark size={42} /><span><strong>JITU AI</strong><small>BUSINESS INTELLIGENCE</small></span></div>
        <div className="chat-engine-pill" title="Gemini models available to this workspace">
          <span key={selectedModel || "default"} className="chat-engine-glyph model-switch-icon" aria-hidden="true">
            <ModernFlowMark size={21} className="chat-provider-mark" title="JITU AI model selector" />
          </span>
          <label className="chat-model-select-wrap">
            <small>GEMINI MODEL</small>
            <select className="chat-model-select" aria-label="Choose Gemini model" value={selectedModel}
              disabled={modelsLoading || availableModels.length < 2 || loading}
              onChange={(event) => setSelectedModel(event.target.value)}>
              {modelsLoading && <option value="">Loading models…</option>}
              {!modelsLoading && availableModels.length === 0 && <option value="">Gemini unavailable</option>}
              {availableModels.map((model) => <option key={model.id} value={model.id}>{model.displayName}</option>)}
            </select>
            <span className="chat-model-caption" role="status" aria-live="polite">
              {modelsLoading ? "Checking available models" : availableModels.length > 1 ? "Selected for your next reply" : availableModels.length === 1 ? "One model available" : modelsUnavailable ? "Model list unavailable" : "No models configured"}
            </span>
          </label>
          <span className="chat-model-status" aria-hidden="true" />
        </div>
      </header>
      <section className="chat-intro-panel">
        <span className="chat-intro-kicker">YOUR BUSINESS CO-PILOT</span>
        <h1>What can we move forward today?</h1>
        <p>Ask a question, work through a business problem or prepare something important. JITU AI will help you take the next clear step.</p>
      </section>

      <div className="flex flex-wrap items-center justify-center gap-4 text-sm">
        <label className="flex items-center gap-2">
          <span>Voice language</span>
          <select
            className="rounded-xl border border-gray-300 bg-white px-3 py-1 text-black"
            value={lang}
            onChange={(e) => setLang(e.target.value)}
          >
            <option value="bn-BD">Bangla</option>
            <option value="en-US">English</option>
          </select>
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            className="h-4 w-4"
            style={checkStyle}
            checked={readAloud}
            onChange={(e) => setReadAloud(e.target.checked)}
          />
          <span>Read replies aloud automatically</span>
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            className="h-4 w-4"
            style={checkStyle}
            checked={useGemini}
            onChange={(e) => setUseGemini(e.target.checked)}
          />
          <span>Use Gemini voice (better Bangla)</span>
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            className="h-4 w-4"
            style={checkStyle}
            checked={autoSend}
            onChange={(e) => setAutoSend(e.target.checked)}
          />
          <span>Send when I stop speaking</span>
        </label>
        {speaking && (
          <button
            className="rounded-xl border border-gray-400 px-3 py-1"
            onClick={stopAllAudio}
          >
            Stop reading
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-3">
        {messages.length === 0 && (
          <p className="text-center text-gray-400">
            Type or press Mic and speak, in Bangla or English.
          </p>
        )}
        {messages.map((m, i) => (
          <div
            key={i}
            className={m.role === "user" ? "chat-message chat-message-user max-w-[85%] self-end" : "chat-message chat-message-ai max-w-[85%] self-start"}
          >
            <div className={m.role === "user" ? "chat-message-bubble chat-message-bubble-user whitespace-pre-wrap rounded-2xl px-4 py-3" : "chat-message-bubble chat-message-bubble-ai whitespace-pre-wrap rounded-2xl px-4 py-3"}>
              {m.text}
            </div>
            {m.role === "model" && (
              <button className="mt-1 rounded-lg border border-gray-400 px-3 py-1 text-xs text-gray-700" onClick={() => speak(m.text)} type="button">
                🔊 Read aloud
              </button>
            )}
          </div>
        ))}
        {loading && (
          <div className="chat-thinking-card" role="status" aria-live="polite">
            <span className="chat-thinking-mark"><ModernFlowMark size={28} /></span>
            <span className="chat-thinking-copy"><strong>JITU is working on it</strong><small>Understanding your request and preparing a useful response</small></span>
            <span className="chat-thinking-indicator"><i /><i /><i /></span>
          </div>
        )}
        {listening && (
          <p className="text-center text-sm text-gray-400">
            Listening... speak now
          </p>
        )}
        {notice && <p className="text-sm text-gray-400">{notice}</p>}
        {error && <p className="text-red-600">{error}</p>}
      </div>

      <div className="flex gap-2">
        <button
          className={
            listening
              ? "bg-blue-600 px-4 py-2"
              : "rounded-xl border border-gray-400 px-4 py-2"
          }
          onClick={listening ? stopListening : startListening}
        >
          {listening ? "Stop" : "Mic"}
        </button>
        <input
          className="flex-1 rounded-xl border border-gray-300 bg-white px-4 py-2 text-black"
          placeholder="Type your message..."
          maxLength={1000}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") sendText(input);
          }}
        />
        <button
          className="rounded-xl bg-blue-600 px-5 py-2 text-white disabled:opacity-50"
          onClick={() => sendText(input)}
          aria-busy={loading}
          disabled={loading}
        >
          Send
        </button>
      </div>

      <p className="chat-model-footnote" aria-live="polite">
        {actualModel && availableModels.find((model) => model.id === actualModel)?.displayName
          ? "Response engine: " + availableModels.find((model) => model.id === actualModel)?.displayName + " · "
          : ""}
        Voice is sent to speech services to turn it into text and back into sound. AI replies are drafts—review them before using.
      </p>
    </main>
  );
}

