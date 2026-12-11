import { Link, Navigate, useLocation, useRouteError } from "react-router-dom";

import { useTranslation } from "#shared/i18n/useTranslation.ts";
import { EmptyState } from "#shared/ui/StatusBanner.tsx";

const LINK_CLASS =
  "rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700";

/** Shown while a lazily loaded page's code is downloading. */
export function PageLoading() {
  const { t } = useTranslation();

  return (
    <p className="p-6 text-sm text-[var(--color-ink-muted)]">
      {t("ui.loading")}
    </p>
  );
}

/** Any address the router does not know. */
export function NotFoundPage() {
  const { t } = useTranslation();

  return (
    <EmptyState
      title={t("ui.pageNotFound")}
      action={
        <Link to="/summary" className={LINK_CLASS}>
          {t("nav.summary")}
        </Link>
      }
    >
      {t("ui.pageNotFoundHint")}
    </EmptyState>
  );
}

/**
 * A page that moved: swaps the old path prefix for the new one and keeps
 * whatever followed it (e.g. a hole id), the query string and the hash.
 * Replaces the history entry, so Back does not bounce through the old URL.
 */
export function PrefixRedirect({ from, to }: { from: string; to: string }) {
  const { pathname, search, hash } = useLocation();
  const rest = pathname.startsWith(from) ? pathname.slice(from.length) : "";

  return <Navigate replace to={{ pathname: `${to}${rest}`, search, hash }} />;
}

/**
 * The root route's errorElement: a render error anywhere below it lands
 * here instead of on React Router's default developer screen.
 */
export function RouteErrorPage() {
  const { t } = useTranslation();
  const error = useRouteError();
  const detail = error instanceof Error ? error.message : null;

  return (
    <div className="min-h-screen bg-slate-100 p-6">
      <div className="mx-auto max-w-xl">
        <EmptyState
          title={t("ui.unexpectedError")}
          action={
            <button
              type="button"
              className={LINK_CLASS}
              onClick={() => window.location.reload()}
            >
              {t("action.reload")}
            </button>
          }
        >
          {t("ui.unexpectedErrorHint")}
          {detail && (
            <span className="mt-2 block font-mono text-xs">{detail}</span>
          )}
        </EmptyState>
      </div>
    </div>
  );
}
