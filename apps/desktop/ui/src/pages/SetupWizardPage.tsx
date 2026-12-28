import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle2, ExternalLink, HelpCircle, Loader2, Send } from "lucide-react";
import { api } from "@/api/client";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { useToast } from "@/components/ui/Toast";
import { t } from "@/lib/i18n";

const TOTAL_STEPS = 6;

export function SetupWizardPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [step, setStep] = useState(1);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Step 1: Account
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  // Step 2: Business
  const [businessName, setBusinessName] = useState("");
  const [taxProfile, setTaxProfile] = useState("vat_company");
  const [tone, setTone] = useState<"friendly" | "formal">("friendly");

  // Step 3: Trendyol
  const [sellerId, setSellerId] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [apiSecret, setApiSecret] = useState("");
  const [guideOpen, setGuideOpen] = useState(false);
  const [testingTrendyol, setTestingTrendyol] = useState(false);
  const [trendyolStatus, setTrendyolStatus] = useState<"idle" | "ok" | "fail">("idle");

  // Step 4: AI
  const [aiMode, setAiMode] = useState<"assistant" | "byok">("assistant");
  const [aiProvider, setAiProvider] = useState("anthropic");
  const [aiApiKey, setAiApiKey] = useState("");

  // Step 5: Telegram
  const [telegramCode, setTelegramCode] = useState<string | null>(null);
  const [telegramUrl, setTelegramUrl] = useState<string | null>(null);
  const [loadingTelegram, setLoadingTelegram] = useState(false);

  const stepLabels = [
    t("wizard.steps.account"),
    t("wizard.steps.business"),
    t("wizard.steps.trendyol"),
    t("wizard.steps.ai"),
    t("wizard.steps.telegram"),
    t("wizard.steps.finish"),
  ];

  function validateStep(current: number): boolean {
    const nextErrors: Record<string, string> = {};

    if (current === 1) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        nextErrors.email = t("wizard.account.errEmail");
      }
      if (password.length < 8) {
        nextErrors.password = t("wizard.account.errPassword");
      }
      if (password !== passwordConfirm) {
        nextErrors.passwordConfirm = t("wizard.account.errPasswordMatch");
      }
      if (!acceptedTerms) {
        nextErrors.terms = t("wizard.account.errTerms");
      }
    } else if (current === 2) {
      if (!businessName.trim()) {
        nextErrors.businessName = t("wizard.business.errName");
      }
    } else if (current === 3) {
      if (!sellerId.trim() || !apiKey.trim() || !apiSecret.trim()) {
        nextErrors.trendyol = t("wizard.trendyol.errFields");
      }
    } else if (current === 4) {
      if (aiMode === "byok" && aiApiKey.trim().length < 8) {
        nextErrors.aiApiKey = t("wizard.ai.errApiKey");
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  function handleNext() {
    if (!validateStep(step)) return;
    setStep((s) => Math.min(TOTAL_STEPS, s + 1));
  }

  async function handleTestTrendyol() {
    if (!validateStep(3)) return;
    setTestingTrendyol(true);
    setTrendyolStatus("idle");
    try {
      const res = await api.testTrendyolConnection({ sellerId, apiKey, apiSecret });
      setTrendyolStatus(res.ok ? "ok" : "fail");
      const message =
        res.message === "DESKTOP_RUNTIME_REQUIRED"
          ? t("wizard.trendyol.desktopRequired")
          : res.ok
            ? t("wizard.trendyol.testSuccess")
            : res.message || t("wizard.trendyol.testFail");
      showToast(message, res.ok ? "success" : "error");
    } catch (error) {
      setTrendyolStatus("fail");
      showToast(
        error instanceof Error
          ? error.message
          : typeof error === "string"
            ? error
            : t("wizard.trendyol.testFail"),
        "error",
      );
    } finally {
      setTestingTrendyol(false);
    }
  }

  async function handleTelegramConnect() {
    setLoadingTelegram(true);
    try {
      const res = await api.requestTelegramLinkCode();
      setTelegramCode(res.code);
      setTelegramUrl(res.botUrl);
    } finally {
      setLoadingTelegram(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 py-4">
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-slate-900">{t("wizard.title")}</h1>
          <Badge variant="default">
            {t("wizard.stepIndicator", { current: step, total: TOTAL_STEPS })}
          </Badge>
        </div>

        <ol className="grid grid-cols-6 gap-2">
          {stepLabels.map((label, idx) => {
            const num = idx + 1;
            const active = num === step;
            const done = num < step;
            return (
              <li
                key={label}
                className={`rounded-lg border px-2 py-1.5 text-center text-xs font-medium ${
                  active
                    ? "border-blue-600 bg-blue-50 text-blue-700"
                    : done
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border-slate-200 bg-white text-slate-400"
                }`}
              >
                {num}. {label}
              </li>
            );
          })}
        </ol>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        {step === 1 && (
          <div className="space-y-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                {t("wizard.account.heading")}
              </h2>
              <p className="text-sm text-slate-600">{t("wizard.account.desc")}</p>
            </div>
            <FormField label={t("wizard.account.email")} required error={errors.email}>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t("wizard.account.emailPlaceholder")}
              />
            </FormField>
            <FormField label={t("wizard.account.password")} required error={errors.password}>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t("wizard.account.passwordPlaceholder")}
              />
            </FormField>
            <FormField
              label={t("wizard.account.passwordConfirm")}
              required
              error={errors.passwordConfirm}
            >
              <Input
                type="password"
                value={passwordConfirm}
                onChange={(e) => setPasswordConfirm(e.target.value)}
              />
            </FormField>
            <div>
              <Checkbox
                label={t("wizard.account.terms")}
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
              />
              {errors.terms && (
                <p className="mt-1 text-xs font-medium text-red-600">{errors.terms}</p>
              )}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                {t("wizard.business.heading")}
              </h2>
              <p className="text-sm text-slate-600">{t("wizard.business.desc")}</p>
            </div>
            <FormField label={t("wizard.business.name")} required error={errors.businessName}>
              <Input
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder={t("wizard.business.namePlaceholder")}
              />
            </FormField>
            <FormField label={t("wizard.business.taxProfile")}>
              <Select
                value={taxProfile}
                onChange={(e) => setTaxProfile(e.target.value)}
                options={[
                  { value: "vat_company", label: t("wizard.business.taxCompany") },
                  {
                    value: "sole",
                    label: `${t("wizard.business.taxSole")} (${t("common.soon")})`,
                    disabled: true,
                  },
                  {
                    value: "exempt",
                    label: `${t("wizard.business.taxExempt")} (${t("common.soon")})`,
                    disabled: true,
                  },
                ]}
              />
            </FormField>
            <FormField label={t("wizard.business.tone")}>
              <div className="grid grid-cols-2 gap-3">
                {(["friendly", "formal"] as const).map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setTone(val)}
                    className={`rounded-lg border px-4 py-3 text-left text-sm font-medium ${
                      tone === val
                        ? "border-blue-600 bg-blue-50 text-blue-700"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {val === "friendly"
                      ? t("wizard.business.toneFriendly")
                      : t("wizard.business.toneFormal")}
                  </button>
                ))}
              </div>
            </FormField>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  {t("wizard.trendyol.heading")}
                </h2>
                <p className="text-sm text-slate-600">{t("wizard.trendyol.desc")}</p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setGuideOpen(true)}>
                <HelpCircle className="h-4 w-4" />
                {t("wizard.trendyol.guideLink")}
              </Button>
            </div>
            <FormField label={t("wizard.trendyol.sellerId")} required>
              <Input value={sellerId} onChange={(e) => setSellerId(e.target.value)} />
            </FormField>
            <FormField label={t("wizard.trendyol.apiKey")} required>
              <Input value={apiKey} onChange={(e) => setApiKey(e.target.value)} />
            </FormField>
            <FormField label={t("wizard.trendyol.apiSecret")} required error={errors.trendyol}>
              <Input
                type="password"
                value={apiSecret}
                onChange={(e) => setApiSecret(e.target.value)}
              />
            </FormField>
            <div className="flex items-center gap-3">
              <Button variant="outline" loading={testingTrendyol} onClick={handleTestTrendyol}>
                {testingTrendyol ? t("wizard.trendyol.testing") : t("wizard.trendyol.testBtn")}
              </Button>
              {trendyolStatus === "ok" && (
                <Badge variant="success">{t("wizard.trendyol.testSuccess")}</Badge>
              )}
              {trendyolStatus === "fail" && (
                <Badge variant="danger">{t("wizard.trendyol.testFail")}</Badge>
              )}
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">{t("wizard.ai.heading")}</h2>
              <p className="text-sm text-slate-600">{t("wizard.ai.desc")}</p>
            </div>
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => setAiMode("assistant")}
                className={`w-full rounded-xl border p-4 text-left ${
                  aiMode === "assistant"
                    ? "border-blue-600 bg-blue-50/70"
                    : "border-slate-200 hover:bg-slate-50"
                }`}
              >
                <div className="font-semibold text-slate-900">{t("wizard.ai.assistantTitle")}</div>
                <p className="mt-1 text-xs text-slate-600">{t("wizard.ai.assistantDesc")}</p>
              </button>

              <button
                type="button"
                onClick={() => setAiMode("byok")}
                className={`w-full rounded-xl border p-4 text-left ${
                  aiMode === "byok"
                    ? "border-blue-600 bg-blue-50/70"
                    : "border-slate-200 hover:bg-slate-50"
                }`}
              >
                <div className="font-semibold text-slate-900">{t("wizard.ai.byokTitle")}</div>
                <p className="mt-1 text-xs text-slate-600">{t("wizard.ai.byokDesc")}</p>
              </button>
            </div>

            {aiMode === "byok" && (
              <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
                <FormField label={t("wizard.ai.provider")}>
                  <Select
                    value={aiProvider}
                    onChange={(e) => setAiProvider(e.target.value)}
                    options={[
                      { value: "anthropic", label: "Anthropic (Claude)" },
                      { value: "openai", label: "OpenAI (GPT)" },
                      { value: "gemini", label: "Google Gemini" },
                    ]}
                  />
                </FormField>
                <FormField label={t("wizard.ai.apiKey")} required error={errors.aiApiKey}>
                  <Input
                    type="password"
                    value={aiApiKey}
                    onChange={(e) => setAiApiKey(e.target.value)}
                    placeholder={t("wizard.ai.apiKeyPlaceholder")}
                  />
                </FormField>
                <p className="text-xs text-slate-500">{t("wizard.ai.note")}</p>
              </div>
            )}
          </div>
        )}

        {step === 5 && (
          <div className="space-y-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                {t("wizard.telegram.heading")}
              </h2>
              <p className="text-sm text-slate-600">{t("wizard.telegram.desc")}</p>
            </div>

            {!telegramCode ? (
              <div className="flex gap-3">
                <Button loading={loadingTelegram} onClick={handleTelegramConnect}>
                  <Send className="h-4 w-4" />
                  {t("wizard.telegram.connectBtn")}
                </Button>
                <Button variant="outline" onClick={() => setStep(6)}>
                  {t("wizard.telegram.laterBtn")}
                </Button>
              </div>
            ) : (
              <div className="space-y-3 rounded-xl border border-blue-200 bg-blue-50 p-4">
                <Badge variant="success">{t("wizard.telegram.connectedBadge")}</Badge>
                <p className="text-sm text-slate-700">{t("wizard.telegram.codeReady")}</p>
                <div className="font-mono text-xl font-bold tracking-wider text-blue-800">
                  {telegramCode}
                </div>
                {telegramUrl && (
                  <a
                    href={telegramUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-700 underline"
                  >
                    {t("wizard.telegram.openBot")}
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            )}
          </div>
        )}

        {step === 6 && (
          <div className="space-y-5 text-center py-4">
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
            <div>
              <h2 className="text-xl font-bold text-slate-900">{t("wizard.finish.heading")}</h2>
            </div>
            <div className="mx-auto flex max-w-md items-center gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4 text-left">
              <Loader2 className="h-5 w-5 shrink-0 animate-spin text-blue-600" />
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  {t("wizard.finish.syncingTitle")}
                </p>
                <p className="text-xs text-slate-600">{t("wizard.finish.syncingDesc")}</p>
              </div>
            </div>
            <div className="flex justify-center gap-3">
              <Button onClick={() => navigate("/urunler")}>
                {t("wizard.finish.uploadCostsBtn")}
              </Button>
              <Button variant="outline" onClick={() => navigate("/")}>
                {t("wizard.finish.goHomeBtn")}
              </Button>
            </div>
          </div>
        )}

        {step < 6 && (
          <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-4">
            <Button
              variant="outline"
              disabled={step === 1}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
            >
              {t("common.back")}
            </Button>
            <Button onClick={handleNext}>{t("common.next")}</Button>
          </div>
        )}
      </div>

      <Modal
        open={guideOpen}
        title={t("wizard.trendyol.guideTitle")}
        onClose={() => setGuideOpen(false)}
        footer={<Button onClick={() => setGuideOpen(false)}>{t("common.close")}</Button>}
      >
        <p>{t("wizard.trendyol.guideBody")}</p>
      </Modal>
    </div>
  );
}
