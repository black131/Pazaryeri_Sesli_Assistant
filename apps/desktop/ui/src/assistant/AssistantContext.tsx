import { createContext, ReactNode, useCallback, useContext, useMemo, useReducer, useState } from "react";
import { useNavigate } from "react-router-dom";
import { describe } from "@/assistant/describe";
import { assistantApi, AssistantReply, Intent } from "@/api/assistant";
import { t } from "@/lib/i18n";

const ROUTES: Record<Intent, string | null> = {
  briefing: "/",
  pending_questions: "/sorular",
  pending_approvals: "/onay-kuyrugu",
  losing_products: "/urunler",
  missing_cost: "/urunler",
  approve: "/onay-kuyrugu", // yalnızca ekran açılır, işlem yapılmaz
  reject: "/onay-kuyrugu",
  unknown: null,
};

export interface Message {
  id: number;
  from: "user" | "assistant" | "error";
  text: string;
}

function reducer(list: Message[], next: Omit<Message, "id">): Message[] {
  return [...list, { ...next, id: (list.at(-1)?.id ?? 0) + 1 }].slice(-30);
}

function speak(text: string) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "tr-TR";
  window.speechSynthesis.speak(utterance);
}

function useAssistantState() {
  const navigate = useNavigate();
  const [messages, add] = useReducer(reducer, []);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loggedIn, setLoggedIn] = useState(assistantApi.isLoggedIn());

  const run = useCallback(
    async (userText: string | null, action: () => Promise<AssistantReply | void>) => {
      if (userText) add({ from: "user", text: userText });
      setBusy(true);
      try {
        const reply = await action();
        if (reply) {
          const speech = describe(reply.intent) ?? reply.speech;
          add({ from: "assistant", text: speech });
          speak(speech);
          const route = ROUTES[reply.intent];
          if (route) navigate(route);
        }
      } catch (error) {
        const raw = error instanceof Error ? error.message : "";
        // Sunucu kapalıyken proxy gövdesiz 5xx döner.
        add({ from: "error", text: !raw || raw.startsWith("HTTP 5") ? t("voice.serverDown") : raw });
      } finally {
        setLoggedIn(assistantApi.isLoggedIn());
        setBusy(false);
      }
    },
    [navigate],
  );

  const command = useCallback(
    (text: string) => {
      setOpen(true);
      if (assistantApi.isLoggedIn()) void run(text, () => assistantApi.command(text));
    },
    [run],
  );

  return useMemo(
    () => ({ messages, open, setOpen, busy, loggedIn, run, command }),
    [messages, open, busy, loggedIn, run, command],
  );
}

const Context = createContext<ReturnType<typeof useAssistantState> | null>(null);

export function AssistantProvider({ children }: { children: ReactNode }) {
  return <Context.Provider value={useAssistantState()}>{children}</Context.Provider>;
}

export function useAssistant() {
  const value = useContext(Context);
  if (!value) throw new Error("AssistantProvider eksik");
  return value;
}
