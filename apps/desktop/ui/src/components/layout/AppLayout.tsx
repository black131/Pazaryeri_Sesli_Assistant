import { NavLink, Outlet } from "react-router-dom";
import { CheckSquare, FileEdit, Home, MessageSquare, Package, Settings, Store } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/api/client";
import { Badge } from "@/components/ui/Badge";
import { AssistantProvider, useAssistant } from "@/assistant/AssistantContext";
import { VoiceAssistant } from "@/components/VoiceAssistant";
import { cn } from "@/lib/cn";
import { t } from "@/lib/i18n";

const NAV_ITEMS = [
  { to: "/", labelKey: "nav.home", icon: Home, end: true },
  { to: "/urunler", labelKey: "nav.profit", icon: Package },
  { to: "/listeleme", labelKey: "nav.listing", icon: FileEdit },
  { to: "/sorular", labelKey: "nav.questions", icon: MessageSquare },
  { to: "/onay-kuyrugu", labelKey: "nav.approval", icon: CheckSquare },
  { to: "/ayarlar", labelKey: "nav.settings", icon: Settings },
];

export function AppLayout() {
  return (
    <AssistantProvider>
      <Shell />
    </AssistantProvider>
  );
}

function Shell() {
  const { open, setOpen } = useAssistant();
  const statusQuery = useQuery({
    queryKey: ["app-status"],
    queryFn: () => api.getAppStatus(),
  });

  const storeName = statusQuery.data?.storeName ?? t("app.defaultStoreName");

  return (
    <div className="app-shell flex min-h-screen flex-col md:flex-row">
      <aside className="flex w-full shrink-0 flex-col border-b border-slate-200/80 bg-white/90 backdrop-blur md:sticky md:top-0 md:h-screen md:w-[258px] md:border-b-0 md:border-r">
        <div className="flex h-[72px] items-center gap-3 px-4 md:px-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-gradient-to-br from-indigo-500 to-violet-700 text-sm font-bold text-white shadow-md shadow-indigo-200/70">
            PA
          </div>
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold tracking-tight text-slate-950">
              {t("app.name")}
            </span>
            <span className="mt-0.5 block text-[11px] font-medium text-slate-400">
              {t("app.tagline")}
            </span>
          </span>
        </div>

        <nav
          aria-label={t("app.primaryNavigation")}
          className="flex gap-1 overflow-x-auto px-3 pb-3 md:block md:flex-1 md:space-y-1 md:overflow-y-auto md:px-4 md:py-5"
        >
          <p className="hidden px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400 md:block">
            {t("app.workspace")}
          </p>
          {NAV_ITEMS.map(({ to, labelKey, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  "flex shrink-0 items-center gap-2.5 rounded-xl border-b-2 border-transparent px-3 py-2.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 md:w-full md:border-b-0",
                  isActive
                    ? "border-indigo-600 bg-indigo-50/90 text-indigo-700 md:bg-indigo-50/90"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-950",
                )
              }
            >
              <Icon className="h-[18px] w-[18px] shrink-0" />
              {t(labelKey)}
            </NavLink>
          ))}
        </nav>

        <div className="hidden border-t border-slate-100/80 p-4 md:block">
          <div className="flex items-center gap-3 rounded-2xl border border-slate-200/70 bg-gradient-to-br from-white to-slate-50 p-3 shadow-sm">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Store className="h-4 w-4" />
            </span>
            <span className="min-w-0">
              <span className="block text-[11px] font-medium uppercase tracking-wide text-slate-500">
                {t("app.activeStore")}
              </span>
              <span className="block truncate text-sm font-semibold text-slate-800">
                {storeName}
              </span>
            </span>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex h-[72px] items-center justify-between border-b border-slate-200/70 bg-white/75 px-4 backdrop-blur-xl md:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/80 bg-white text-slate-600 shadow-sm">
              <Store className="h-4 w-4" />
            </div>
            <span className="text-sm font-semibold text-slate-900">{storeName}</span>
            <select
              disabled
              aria-label={t("app.storeSelectorPlaceholder")}
              className="max-w-[155px] cursor-not-allowed rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-500 sm:max-w-none"
            >
              <option>{t("app.storeSelectorPlaceholder")}</option>
            </select>
          </div>

          <div className="flex items-center gap-3">
            {import.meta.env.DEV && <Badge variant="muted">{t("app.devBadge")}</Badge>}
            {import.meta.env.DEV && !open && (
              <button
                onClick={() => setOpen(true)}
                className="rounded-xl bg-slate-950 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
              >
                {t("voice.title")}
              </button>
            )}
          </div>
        </header>

        <main className="page-enter flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-9 lg:py-9">
          <Outlet />
        </main>
      </div>
      {import.meta.env.DEV && <VoiceAssistant />}
    </div>
  );
}
