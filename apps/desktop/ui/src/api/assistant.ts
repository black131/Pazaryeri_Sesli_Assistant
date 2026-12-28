// Sesli asistan sunucu çağrıları. Geliştirme modunda Vite proxy'si /v1 isteklerini
// sunucuya iletir. Üretimde bu çağrılar Tauri komutlarına taşınmalı.
export type Intent =
  | "briefing"
  | "pending_questions"
  | "pending_approvals"
  | "losing_products"
  | "missing_cost"
  | "approve"
  | "reject"
  | "unknown";

export interface AssistantReply {
  intent: Intent;
  speech: string;
  requires_confirmation: boolean;
}

let token: string | null = null; // yalnızca bellekte tutulur

async function send<T>(path: string, body: BodyInit, contentType: string): Promise<T> {
  const headers: Record<string, string> = { "Content-Type": contentType };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(path, { method: "POST", headers, body });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401) token = null;
    throw new Error(data.error ?? `HTTP ${res.status}`);
  }
  return data as T;
}

export const assistantApi = {
  isLoggedIn: () => token !== null,
  register: (email: string, password: string) =>
    send<unknown>("/v1/accounts", JSON.stringify({ email, password }), "application/json"),
  async login(email: string, password: string) {
    const body = JSON.stringify({ email, password });
    token = (await send<{ token: string }>("/v1/sessions", body, "application/json")).token;
  },
  command: (text: string) =>
    send<AssistantReply>("/v1/assistant/command", JSON.stringify({ text }), "application/json"),
  voice: (audio: Blob) =>
    send<AssistantReply>("/v1/assistant/voice", audio, audio.type.split(";")[0]),
};
