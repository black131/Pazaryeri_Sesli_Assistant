import { useState } from "react";
import { sampleProducts } from "@/data/ornek";
import { cn } from "@/lib/cn";
import { formatMoney } from "@/lib/format";
import { t } from "@/lib/i18n";

const FILTERS = ["all", "loss", "missing"] as const;

export function ProductsProfitPage() {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");
  const rows = sampleProducts.filter((p) =>
    filter === "loss" ? p.profit?.startsWith("-") : filter === "missing" ? p.cost === null : true,
  );

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-semibold text-slate-900">{t("products.title")}</h1>
        <span className="rounded-full bg-slate-200 px-3 py-1 text-xs font-medium text-slate-700">{t("common.sample")}</span>
      </div>
      <div className="flex gap-2">
        {FILTERS.map((f) => (
          <button key={f} onClick={() => setFilter(f)} aria-pressed={filter === f}
            className={cn("rounded-full px-4 py-2 text-sm font-medium",
              filter === f ? "bg-[#14213D] text-white" : "border border-slate-300 bg-white text-slate-700")}>
            {t(`products.filters.${f}`)}
          </button>
        ))}
      </div>
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-sm tabular-nums">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              {["name", "price", "cost", "commission", "cargo", "profit"].map((h) => (
                <th key={h} className="p-4 text-right font-medium first:text-left">{t(`products.${h}`)}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {rows.map((p) => (
              <tr key={p.id} className="text-right">
                <td className="p-4 text-left font-medium text-slate-900">{p.name}</td>
                <td className="p-4">{formatMoney(p.price)}</td>
                <td className="p-4">{p.cost ? formatMoney(p.cost) : "—"}</td>
                <td className="p-4">{formatMoney(p.commission)}</td>
                <td className="p-4">{formatMoney(p.cargo)}</td>
                <td className={cn("p-4 font-semibold", p.profit?.startsWith("-") ? "text-red-700" : "text-emerald-700")}>
                  {p.profit ? formatMoney(p.profit) : <span className="text-amber-700">{t("products.missing")}</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <p className="p-6 text-sm text-slate-500">{t("products.empty")}</p>}
      </div>
    </div>
  );
}
