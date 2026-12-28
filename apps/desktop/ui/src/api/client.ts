import { invoke } from "@tauri-apps/api/core";
import type {
  AppStatusDto,
  QuestionPageDto,
  TelegramLinkCodeResponse,
  TestTrendyolRequest,
  TestTrendyolResponse,
} from "@/api/bindings";

function isTauriRuntime(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

/**
 * Arayüz, Tauri komutlarını yalnızca bu katman üzerinden çağırır.
 */
export const api = {
  async getAppStatus(): Promise<AppStatusDto> {
    if (isTauriRuntime()) {
      return invoke<AppStatusDto>("get_app_status");
    }
    return {
      version: "0.1.0-dev",
      dbReady: true,
      storeName: "Örnek Mağaza",
      runtime: "mock",
    };
  },

  async testTrendyolConnection(payload: TestTrendyolRequest): Promise<TestTrendyolResponse> {
    if (!isTauriRuntime()) {
      return { ok: false, message: "DESKTOP_RUNTIME_REQUIRED" };
    }

    const response = await invoke<TestTrendyolResponse>("test_trendyol_connection", {
      payload,
    });
    if (response.ok) {
      await invoke<void>("save_trendyol_credentials", { payload });
    }
    return response;
  },

  async listPendingQuestions(page: number): Promise<QuestionPageDto> {
    if (!isTauriRuntime()) {
      throw new Error("Canlı Trendyol soruları için masaüstü uygulamasını açın.");
    }
    return invoke<QuestionPageDto>("list_pending_questions", { page });
  },

  async requestTelegramLinkCode(): Promise<TelegramLinkCodeResponse> {
    if (isTauriRuntime()) {
      return invoke<TelegramLinkCodeResponse>("request_telegram_link_code");
    }
    await new Promise((r) => setTimeout(r, 300));
    const code = "PSA-749218";
    return {
      code,
      botUrl: `https://t.me/PazaryeriAsistanBot?start=${code}`,
      expiresInSeconds: 600,
    };
  },
};
