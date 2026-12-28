// Niyete göre seslendirilecek özet. ÖRNEK VERİ kullanır; tutarları hesaplamaz.
import type { Intent } from "@/api/assistant";
import { sampleDrafts, sampleLosses, sampleProducts, sampleQuestions } from "@/data/ornek";
import { formatMoney } from "@/lib/format";
import { t } from "@/lib/i18n";

export function describe(intent: Intent): string | null {
  const urgent = [...sampleQuestions].sort((a, b) => a.hoursLeft - b.hoursLeft)[0];
  const questions = t("say.questions", { count: sampleQuestions.length, product: urgent.product, hours: urgent.hoursLeft });
  const losses = sampleLosses
    .map((l) => t("say.loss", { product: l.product, amount: formatMoney(l.unitProfit) }))
    .join(" ");
  const approvals = t("say.approvals", { count: sampleDrafts.length });
  const missing = sampleProducts.filter((p) => p.cost === null).map((p) => p.name).join(", ");

  const texts: Partial<Record<Intent, string>> = {
    briefing: [questions, losses, approvals].join(" "),
    pending_questions: questions,
    losing_products: losses,
    pending_approvals: approvals,
    missing_cost: t("say.missing", { products: missing }),
  };
  const text = texts[intent];
  return text ? `${t("say.prefix")} ${text}` : null;
}
