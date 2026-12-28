import { EmptyState } from "@/components/ui/States";
import { t } from "@/lib/i18n";

export function SettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{t("settings.title")}</h1>
        <p className="mt-1 text-sm text-slate-600">{t("settings.subtitle")}</p>
      </div>
      <EmptyState title={t("settings.title")} description={t("settings.subtitle")} />
    </div>
  );
}
