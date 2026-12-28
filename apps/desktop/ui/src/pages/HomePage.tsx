import { Link } from "react-router-dom";
import { ArrowRight, ClipboardCheck, MessageCircle, ShieldCheck, TrendingDown } from "lucide-react";
import { sampleDrafts, sampleLosses, sampleProducts, sampleQuestions } from "@/data/ornek";
import { cn } from "@/lib/cn";
import { formatMoney } from "@/lib/format";
import { t } from "@/lib/i18n";

const PROFITS = sampleProducts.flatMap((p) =>
  p.profit ? [{ name: p.name, profit: p.profit }] : [],
);
// Yalnızca çubuk uzunluğu için; para hesabı yapılmaz.
const LARGEST = Math.max(...PROFITS.map((p) => Math.abs(Number(p.profit))));

export function HomePage() {
  const sampleApprovals = sampleDrafts.length;
  const urgent = sampleQuestions[0];
  const tasks = [
    {
      key: "question",
      title: t("home.tasks.question", { product: urgent.product }),
      reason: t("home.tasks.questionReason", { hours: urgent.hoursLeft }),
      to: `/sorular?q=${urgent.id}`,
    },
    ...sampleLosses.map((l) => ({
      key: l.product,
      title: t("home.tasks.loss", { product: l.product }),
      reason: t("home.tasks.lossReason", { amount: formatMoney(l.unitProfit) }),
      to: "/urunler",
    })),
    {
      key: "approval",
      title: t("home.tasks.approval", { count: sampleApprovals }),
      reason: t("home.tasks.approvalReason"),
      to: "/onay-kuyrugu",
    },
  ];
  const stats = [
    {
      label: t("home.stats.questions"),
      value: sampleQuestions.length,
      to: "/sorular",
      icon: MessageCircle,
      tone: "bg-indigo-50 text-indigo-700",
    },
    {
      label: t("home.stats.losses"),
      value: sampleLosses.length,
      to: "/urunler",
      icon: TrendingDown,
      tone: "bg-rose-50 text-rose-700",
    },
    {
      label: t("home.stats.approvals"),
      value: sampleApprovals,
      to: "/onay-kuyrugu",
      icon: ClipboardCheck,
      tone: "bg-emerald-50 text-emerald-700",
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <section className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-[#171A35] via-[#28255A] to-[#4137A5] p-6 text-white shadow-xl shadow-indigo-950/10 sm:p-8 lg:p-10">
        <div
          aria-hidden
          className="absolute -right-20 -top-28 -z-10 h-80 w-80 rounded-full bg-indigo-400/20 blur-3xl"
        />
        <div
          aria-hidden
          className="absolute right-16 top-12 -z-10 h-36 w-36 rounded-full border border-white/10 sm:right-28"
        />
        <div
          aria-hidden
          className="absolute right-28 top-24 -z-10 h-16 w-16 rounded-full bg-violet-400/20 blur-xl"
        />
        <div className="relative flex flex-wrap items-end justify-between gap-8">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-indigo-100 backdrop-blur">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              {t("common.sample")}
            </span>
            <h1 className="mt-5 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              {t("home.hero")}
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-indigo-100/85 sm:text-base">
              {t("home.notConnected")}
            </p>
          </div>
          <Link
            to="/kurulum"
            className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-indigo-800 shadow-lg shadow-indigo-950/10 transition hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-indigo-900"
          >
            {t("home.connect")} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map(({ label, value, to, icon: Icon, tone }) => (
          <Link
            key={label}
            to={to}
            className="group rounded-2xl border border-slate-200/80 bg-white/90 p-5 shadow-[0_4px_18px_-12px_rgba(15,23,42,0.28)] transition duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:bg-white hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
          >
            <div className="flex items-start justify-between">
              <span className={cn("flex h-10 w-10 items-center justify-center rounded-xl", tone)}>
                <Icon className="h-[18px] w-[18px]" />
              </span>
              <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-indigo-600" />
            </div>
            <p className="mt-5 text-3xl font-semibold tracking-tight text-slate-950 tabular-nums">
              {value}
            </p>
            <p className="mt-1 text-sm font-medium text-slate-600">{label}</p>
          </Link>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-3">
          <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
            <h2 className="text-base font-semibold text-slate-900">{t("home.todayTitle")}</h2>
          </div>
          <ul className="divide-y divide-slate-100">
            {tasks.map((task, i) => (
              <li key={task.key}>
                <Link
                  to={task.to}
                  className="group flex items-center gap-4 px-5 py-4 transition hover:bg-slate-50 sm:px-6"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-sm font-semibold text-slate-600 transition group-hover:bg-indigo-50 group-hover:text-indigo-700">
                    {i + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium text-slate-900">{task.title}</span>
                    <span className="mt-1 block text-sm text-slate-500">{task.reason}</span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-indigo-600" />
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 lg:col-span-2">
          <h2 className="text-base font-semibold text-slate-900">{t("home.profitChart")}</h2>
          <ul className="mt-5 space-y-5">
            {PROFITS.map((p) => (
              <li key={p.name}>
                <div className="flex justify-between gap-3 text-sm">
                  <span className="truncate text-slate-600">{p.name}</span>
                  <span
                    className={cn(
                      "shrink-0 font-semibold tabular-nums",
                      p.profit.startsWith("-") ? "text-rose-700" : "text-emerald-700",
                    )}
                  >
                    {formatMoney(p.profit)}
                  </span>
                </div>
                <div className="mt-2.5 h-2 rounded-full bg-slate-100">
                  <div
                    className={cn(
                      "h-full rounded-full",
                      p.profit.startsWith("-") ? "bg-rose-500" : "bg-emerald-500",
                    )}
                    style={{ width: `${(Math.abs(Number(p.profit)) / LARGEST) * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="flex items-start gap-3 rounded-2xl border border-emerald-100 bg-emerald-50/70 px-4 py-3.5 text-sm text-emerald-900">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
        <p>{t("home.trust")}</p>
      </div>
    </div>
  );
}
