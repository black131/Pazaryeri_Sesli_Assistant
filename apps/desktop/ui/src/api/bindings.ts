/**
 * Bu dosya üretimde `tauri-specta` tarafından Rust çekirdek komutlarından
 * otomatik üretilir. Hafta 1'de çekirdek sözleşmesinin tip tanımları burada tutulur.
 */

export interface AppStatusDto {
  version: string;
  dbReady: boolean;
  storeName: string;
  runtime: "tauri" | "mock";
}

export interface TestTrendyolRequest {
  sellerId: string;
  apiKey: string;
  apiSecret: string;
}

export interface TestTrendyolResponse {
  ok: boolean;
  message: string;
}

export interface QuestionDto {
  id: string;
  productName: string;
  text: string;
  createdAtMs: number;
}

export interface QuestionPageDto {
  questions: QuestionDto[];
  page: number;
  totalPages: number;
}

export interface TelegramLinkCodeResponse {
  code: string;
  botUrl: string;
  expiresInSeconds: number;
}
