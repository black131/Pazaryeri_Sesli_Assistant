import { FormEvent, useEffect, useRef, useState } from "react";
import { Mic, Square, X } from "lucide-react";
import { assistantApi } from "@/api/assistant";
import { useAssistant } from "@/assistant/AssistantContext";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { t } from "@/lib/i18n";

const MAX_RECORD_MS = 15_000;
const INPUT =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500";

export function VoiceAssistant() {
  const { messages, open, setOpen, busy, loggedIn, run, command } = useAssistant();
  const [recording, setRecording] = useState(false);
  const [creating, setCreating] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [text, setText] = useState("");
  const recorder = useRef<MediaRecorder | null>(null);
  const timer = useRef<number>();
  const end = useRef<HTMLDivElement>(null);

  // Süslü parantez şart: yeni tarayıcılarda scrollIntoView Promise döndürür ve
  // efektin dönüş değeri temizlik fonksiyonu sanılır.
  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [messages, open]);

  // Panel kapanırsa mikrofon açık kalmasın.
  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
      if (recorder.current?.state === "recording") {
        recorder.current.onstop = null;
        recorder.current.stream.getTracks().forEach((track) => track.stop());
      }
    },
    [],
  );

  async function toggleRecording() {
    if (recording) return recorder.current?.stop();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks: Blob[] = [];
      const rec = new MediaRecorder(stream);
      rec.ondataavailable = (e) => chunks.push(e.data);
      rec.onstop = () => {
        window.clearTimeout(timer.current);
        stream.getTracks().forEach((track) => track.stop());
        setRecording(false);
        void run(t("voice.spoken"), () =>
          assistantApi.voice(new Blob(chunks, { type: rec.mimeType })),
        );
      };
      recorder.current = rec;
      rec.start();
      setRecording(true);
      timer.current = window.setTimeout(() => rec.stop(), MAX_RECORD_MS);
    } catch {
      void run(null, () => Promise.reject(new Error(t("voice.micDenied"))));
    }
  }

  function login(e: FormEvent) {
    e.preventDefault();
    void run(null, async () => {
      if (creating) await assistantApi.register(email, password);
      await assistantApi.login(email, password);
      setPassword("");
    });
  }

  function sendText(e: FormEvent) {
    e.preventDefault();
    if (!text.trim() || busy) return;
    command(text.trim());
    setText("");
  }

  // Kayıt sürerken panel kapatılmaz.
  if (!open) return null;

  return (
    <aside
      aria-label={t("voice.title")}
      className="fixed inset-y-0 right-0 z-40 flex w-[360px] flex-col border-l border-slate-200 bg-white shadow-2xl xl:sticky xl:top-0 xl:h-screen xl:shadow-none"
    >
      <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
        <h2 className="text-base font-semibold text-slate-900">{t("voice.title")}</h2>
        <button onClick={() => setOpen(false)} disabled={recording} aria-label={t("voice.close")}
          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-40">
          <X className="h-4 w-4" />
        </button>
      </div>

      <div aria-live="polite" className="flex-1 space-y-3 overflow-y-auto p-5">
        {messages.length === 0 && (
          <p className="text-sm leading-6 text-slate-500">{t("voice.intro")}</p>
        )}
        {messages.map((m) => (
          <p key={m.id}
            className={cn(
              "w-fit max-w-[85%] rounded-2xl px-4 py-2.5 text-sm",
              m.from === "user" && "ml-auto rounded-br-sm bg-indigo-600 text-white",
              m.from === "assistant" && "rounded-bl-sm bg-slate-100 text-slate-900",
              m.from === "error" && "bg-red-50 text-red-800",
            )}>
            {m.text}
          </p>
        ))}
        <div ref={end} />
      </div>

      {loggedIn ? (
        <div className="flex flex-col items-center gap-3 border-t border-slate-200 p-5">
          <button onClick={toggleRecording} disabled={busy}
            aria-label={t(recording ? "voice.stop" : "voice.start")}
            className="relative flex h-20 w-20 items-center justify-center rounded-full bg-amber-400 text-slate-900 transition hover:bg-amber-300 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-500 disabled:opacity-50">
            {recording && (
              <span className="absolute inset-0 rounded-full bg-amber-400 opacity-60 motion-safe:animate-ping" />
            )}
            {recording ? <Square className="relative h-7 w-7" /> : <Mic className="relative h-8 w-8" />}
          </button>
          <p className="text-xs text-slate-500">
            {t(recording ? "voice.listening" : busy ? "common.loading" : "voice.start")}
          </p>
          <form onSubmit={sendText} className="w-full">
            <input className={INPUT} value={text} maxLength={500} disabled={recording}
              aria-label={t("voice.typeHint")} placeholder={t("voice.typeHint")}
              onChange={(e) => setText(e.target.value)} />
          </form>
        </div>
      ) : (
        <form onSubmit={login} className="space-y-3 border-t border-slate-200 p-5">
          <input className={INPUT} type="email" required value={email} aria-label={t("voice.email")}
            placeholder={t("voice.email")} onChange={(e) => setEmail(e.target.value)} />
          <input className={INPUT} type="password" required minLength={8} value={password}
            aria-label={t("voice.password")} placeholder={t("voice.password")}
            onChange={(e) => setPassword(e.target.value)} />
          <Button type="submit" loading={busy} className="w-full">
            {t(creating ? "voice.register" : "voice.login")}
          </Button>
          <button type="button" onClick={() => setCreating((v) => !v)}
            className="w-full text-sm text-indigo-700 hover:underline">
            {t(creating ? "voice.haveAccount" : "voice.noAccount")}
          </button>
        </form>
      )}
    </aside>
  );
}
