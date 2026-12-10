import { useTranslation } from "../../i18n/useTranslation";
import type { ReactNode } from "react";

import type { SaveStatus } from "../../hooks/useSaveStatus";
import { Button } from "./Button";

/**
 * The one way this app tells you what just happened.
 *
 * Messages were previously assembled inline on each page with its own
 * colours and wording, which is why a successful save said nothing at
 * all on four pages while a failed one replaced the whole editor with
 * an "Unable to load" panel, hiding the very edits it was asking you to
 * retry (TC-TUB-408, TC-COM-406).
 */

type Tone = "info" | "error" | "success" | "warning";

const TONES: Record<Tone, { box: string; label: string }> = {
  info: {
    box: "border-[var(--color-rule)] bg-[var(--color-sheet)] text-[var(--color-ink-muted)]",
    label: "Loading",
  },
  error: {
    box: "border-[color-mix(in_srgb,var(--color-danger)_30%,white)] bg-[var(--color-danger-soft)] text-[var(--color-danger)]",
    label: "Problem",
  },
  success: {
    box: "border-[color-mix(in_srgb,var(--color-ok)_30%,white)] bg-[var(--color-ok-soft)] text-[var(--color-ok)]",
    label: "Done",
  },
  warning: {
    box: "border-[color-mix(in_srgb,var(--color-amber)_30%,white)] bg-[var(--color-amber-soft)] text-[var(--color-amber)]",
    label: "Check",
  },
};

type StatusBannerProps = {
  tone: Tone;
  children: ReactNode;
  /** Shown as a button on the right, for a Retry or a Reload. */
  action?: { label: string; onClick: () => void };
  className?: string;
};

export function StatusBanner({
  tone,
  children,
  action,
  className = "",
}: StatusBannerProps) {
  const styles = TONES[tone];

  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      aria-live={tone === "error" ? "assertive" : "polite"}
      className={`
        mb-4 flex flex-wrap items-center justify-between gap-3
        rounded-md border px-4 py-2.5 text-sm
        ${styles.box} ${className}
      `}
    >
      <div className="min-w-0 flex-1">{children}</div>

      {action && (
        <Button size="sm" variant="quiet" onClick={action.onClick}>
          {action.label}
        </Button>
      )}
    </div>
  );
}

/**
 * Renders a `useSaveStatus` result. Returns nothing while idle or
 * saving, because the button itself already says "Saving...".
 */
export function SaveStatusBanner({
  status,
  onRetry,
}: {
  status: SaveStatus;
  onRetry?: () => void;
}) {
  const { t } = useTranslation();
  if (status.kind === "saved") {
    return <StatusBanner tone="success">{status.message}</StatusBanner>;
  }

  if (status.kind === "error") {
    return (
      <StatusBanner
        tone="error"
        action={onRetry ? { label: t("dynamic.referenceTryAgain"), onClick: onRetry } : undefined}
      >
        {status.message}
      </StatusBanner>
    );
  }

  return null;
}

/**
 * The "nothing here yet" panel. An empty screen is an invitation to
 * act, so it always names the action that fills it.
 */
export function EmptyState({
  title,
  children,
  action,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-lg border border-dashed border-[var(--color-rule-strong)] bg-[var(--color-sheet)] px-6 py-12 text-center">
      <h3 className="text-base font-semibold text-[var(--color-ink)]">
        {title}
      </h3>

      {children && (
        <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-[var(--color-ink-muted)]">
          {children}
        </p>
      )}

      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}
