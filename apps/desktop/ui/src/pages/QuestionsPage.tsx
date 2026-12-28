import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Clock3, Search, ShieldCheck, SlidersHorizontal } from "lucide-react";
import type { QuestionDto, QuestionPageDto } from "@/api/bindings";
import { api } from "@/api/client";
import { Button } from "@/components/ui/Button";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/States";
import { cn } from "@/lib/cn";
import { t } from "@/lib/i18n";

const DATE_FORMAT = new Intl.DateTimeFormat("tr-TR", {
  dateStyle: "medium",
  timeStyle: "short",
});
const DAY_MS = 24 * 60 * 60 * 1000;
type QuestionFilter = "all" | "older";
const EMPTY_QUESTIONS: QuestionDto[] = [];

export function QuestionsPage() {
  const [params, setParams] = useSearchParams();
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<QuestionFilter>("all");
  const questionsQuery = useQuery<QuestionPageDto, unknown>({
    queryKey: ["trendyol", "pending-questions", page],
    queryFn: () => api.listPendingQuestions(page),
    retry: false,
  });
  const questions = questionsQuery.data?.questions ?? EMPTY_QUESTIONS;
  const errorMessage =
    questionsQuery.error instanceof Error
      ? questionsQuery.error.message
      : typeof questionsQuery.error === "string"
        ? questionsQuery.error
        : t("common.errorGeneric");
  const filteredQuestions = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase("tr-TR");
    return questions
      .filter((question) => {
        const matchesSearch =
          !normalizedSearch ||
          `${question.productName} ${question.text}`
            .toLocaleLowerCase("tr-TR")
            .includes(normalizedSearch);
        const matchesAge = filter === "all" || Date.now() - question.createdAtMs >= DAY_MS;
        return matchesSearch && matchesAge;
      })
      .sort((first, second) => first.createdAtMs - second.createdAtMs);
  }, [filter, questions, search]);
  const selected =
    filteredQuestions.find((question) => question.id === params.get("q")) ?? filteredQuestions[0];
  const refreshedAt = questionsQuery.dataUpdatedAt
    ? DATE_FORMAT.format(new Date(questionsQuery.dataUpdatedAt))
    : null;

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-indigo-600">
            {t("questions.eyebrow")}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
              {t("questions.title")}
            </h1>
            {questionsQuery.isSuccess && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                {t("questions.live")}
              </span>
            )}
          </div>
          <p className="mt-1.5 text-sm text-slate-500">{t("questions.subtitle")}</p>
        </div>
        <div className="flex items-center gap-3">
          {refreshedAt && (
            <span className="hidden text-right text-xs text-slate-500 sm:block">
              <span className="block font-medium text-slate-700">{t("questions.lastUpdated")}</span>
              <span>{refreshedAt}</span>
            </span>
          )}
          <Button
            variant="outline"
            size="sm"
            loading={questionsQuery.isFetching}
            onClick={() => void questionsQuery.refetch()}
          >
            {t("common.refresh")}
          </Button>
        </div>
      </header>

      {questionsQuery.isPending ? (
        <LoadingState />
      ) : questionsQuery.isError ? (
        <ErrorState
          message={errorMessage}
          onRetry={() => {
            void questionsQuery.refetch();
          }}
        />
      ) : questions.length === 0 ? (
        <EmptyState
          title={t("questions.emptyTitle")}
          description={t("questions.emptyDescription")}
        />
      ) : (
        <>
          <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_8px_30px_-20px_rgba(15,23,42,0.3)]">
            <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <label className="relative block min-w-0 flex-1 sm:max-w-sm">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={t("questions.searchPlaceholder")}
                  aria-label={t("questions.searchPlaceholder")}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-9 pr-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-500/10"
                />
              </label>
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-slate-400" />
                <div className="flex rounded-xl bg-slate-100 p-1">
                  {(["all", "older"] as const).map((filterOption) => (
                    <button
                      key={filterOption}
                      type="button"
                      aria-pressed={filter === filterOption}
                      onClick={() => setFilter(filterOption)}
                      className={cn(
                        "rounded-lg px-3 py-1.5 text-xs font-medium transition",
                        filter === filterOption
                          ? "bg-white text-slate-900 shadow-sm"
                          : "text-slate-500 hover:text-slate-800",
                      )}
                    >
                      {t(`questions.filters.${filterOption}`)}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="grid md:grid-cols-[minmax(250px,0.8fr)_minmax(0,1.2fr)]">
              <div className="border-b border-slate-100 md:border-b-0 md:border-r">
                <div className="flex items-center justify-between px-4 py-3 sm:px-5">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {t("questions.inbox")}
                  </h2>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold tabular-nums text-slate-600">
                    {filteredQuestions.length}
                  </span>
                </div>
                {filteredQuestions.length > 0 ? (
                  <ul className="max-h-[55vh] divide-y divide-slate-100 overflow-y-auto">
                    {filteredQuestions.map((question) => {
                      const isOlder = Date.now() - question.createdAtMs >= DAY_MS;
                      return (
                        <li key={question.id}>
                          <button
                            onClick={() => setParams({ q: question.id })}
                            aria-current={question.id === selected?.id}
                            className={cn(
                              "w-full border-l-2 border-transparent px-4 py-3.5 text-left transition hover:bg-slate-50 sm:px-5",
                              question.id === selected?.id &&
                                "border-l-indigo-600 bg-indigo-50/70 hover:bg-indigo-50/70",
                            )}
                          >
                            <span className="flex items-center justify-between gap-2">
                              <span className="truncate text-sm font-medium text-slate-900">
                                {question.productName || t("questions.unknownProduct")}
                              </span>
                              {isOlder && (
                                <span className="shrink-0 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                                  {t("questions.older")}
                                </span>
                              )}
                            </span>
                            <span className="mt-1.5 block line-clamp-2 text-xs leading-5 text-slate-500">
                              {question.text}
                            </span>
                            <span className="mt-2 flex items-center gap-1 text-[11px] text-slate-400">
                              <Clock3 className="h-3 w-3" />
                              {DATE_FORMAT.format(new Date(question.createdAtMs))}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="px-5 py-10 text-center text-sm text-slate-500">
                    {questions.length === 0
                      ? t("questions.emptyDescription")
                      : t("questions.noFilteredResults")}
                  </p>
                )}
              </div>

              {selected ? (
                <section className="flex min-h-[340px] flex-col p-5 sm:p-7">
                  <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                        {t("questions.product")}
                      </p>
                      <h2 className="mt-1 text-base font-semibold text-slate-900">
                        {selected.productName || t("questions.unknownProduct")}
                      </h2>
                    </div>
                    <span className="shrink-0 rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs text-slate-500">
                      {DATE_FORMAT.format(new Date(selected.createdAtMs))}
                    </span>
                  </div>
                  <div className="mt-6">
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                      {t("questions.customerQuestion")}
                    </p>
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-800">
                      {selected.text}
                    </p>
                  </div>
                  <div className="mt-auto flex items-start gap-2 rounded-xl border border-emerald-100 bg-emerald-50/70 p-3 text-xs leading-5 text-emerald-900">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                    <p>{t("questions.readOnlyHint")}</p>
                  </div>
                </section>
              ) : (
                <div className="flex min-h-[280px] items-center justify-center p-8 text-center text-sm text-slate-500">
                  {t("questions.selectQuestion")}
                </div>
              )}
            </div>
          </section>

          {questionsQuery.data && questionsQuery.data.totalPages > 1 && (
            <div className="flex items-center justify-between">
              <Button
                variant="outline"
                size="sm"
                disabled={page === 0 || questionsQuery.isFetching}
                onClick={() => {
                  setPage((current) => current - 1);
                  setParams({});
                }}
              >
                {t("common.previous")}
              </Button>
              <span className="text-sm text-slate-500">
                {t("common.pageOf", {
                  page: questionsQuery.data.page + 1,
                  total: questionsQuery.data.totalPages,
                })}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page + 1 >= questionsQuery.data.totalPages || questionsQuery.isFetching}
                onClick={() => {
                  setPage((current) => current + 1);
                  setParams({});
                }}
              >
                {t("common.nextPage")}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
