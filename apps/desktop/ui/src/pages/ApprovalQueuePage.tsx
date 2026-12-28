import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { sampleDrafts } from "@/data/ornek";
import { t } from "@/lib/i18n";

export function ApprovalQueuePage() {
  const [decisions, setDecisions] = useState<Record<string, "approved" | "rejected">>({});
  const decide = (id: string, value: "approved" | "rejected") =>
    setDecisions((d) => ({ ...d, [id]: value }));

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-semibold text-slate-900">{t("queue.title")}</h1>
        <span className="rounded-full bg-slate-200 px-3 py-1 text-xs font-medium text-slate-700">{t("common.sample")}</span>
      </div>
      {sampleDrafts.map((draft) => (
        <article key={draft.id} className="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
          <div>
            <h2 className="font-semibold text-slate-900">{draft.title}</h2>
            <p className="text-sm text-slate-500">{draft.reason}</p>
          </div>
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div className="rounded-lg bg-slate-50 p-3">
              <dt className="text-slate-500">{t("queue.before")}</dt>
              <dd className="mt-1 text-slate-900">{draft.before}</dd>
            </div>
            <div className="rounded-lg bg-emerald-50 p-3">
              <dt className="text-emerald-800">{t("queue.after")}</dt>
              <dd className="mt-1 text-slate-900">{draft.after}</dd>
            </div>
          </dl>
          {decisions[draft.id] ? (
            <p className="text-sm font-medium text-slate-700">{t(`queue.${decisions[draft.id]}`)}</p>
          ) : (
            <div className="flex gap-3">
              <Button onClick={() => decide(draft.id, "approved")}>{t("queue.approve")}</Button>
              <button onClick={() => decide(draft.id, "rejected")}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
                {t("queue.reject")}
              </button>
            </div>
          )}
        </article>
      ))}
    </div>
  );
}
