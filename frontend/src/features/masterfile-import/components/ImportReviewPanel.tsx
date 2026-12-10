import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";

import { Button } from "#shared/ui/Button.tsx";
import { StatusBanner } from "#shared/ui/StatusBanner.tsx";

import {
  TARGET_LABEL,
  type ImportTarget,
  type useMasterfileImport,
} from "../hooks/useMasterfileImport";

type MasterfileImport = ReturnType<typeof useMasterfileImport>;

type ImportReviewPanelProps = Pick<
  MasterfileImport,
  | "fileName"
  | "targets"
  | "isSaving"
  | "outcomes"
  | "overrides"
  | "correct"
  | "toggleTarget"
  | "save"
> & {
  resolved: NonNullable<MasterfileImport["resolved"]>;
};

/**
 * What a read masterfile would write: the hole it matched, the problems
 * found and the corrections made, the sheets to write, and how the
 * write went.
 */
export function ImportReviewPanel({
  fileName,
  resolved,
  targets,
  isSaving,
  outcomes,
  overrides,
  correct,
  toggleTarget,
  save,
}: ImportReviewPanelProps) {
  const blockers = resolved?.issues.filter((i) => i.severity === "blocker") ?? [];
  const warnings = resolved?.issues.filter((i) => i.severity === "warning") ?? [];
  const notes = resolved?.issues.filter((i) => i.severity === "note") ?? [];

  const chosenCount = targets.filter((t) => t.selected && t.inFile).length;

  /** Still unmatched, after whatever the user has corrected. */
  const unresolvedCount =
    resolved?.issues.filter(
      (issue) => issue.severity === "warning" && issue.options,
    ).length ?? 0;

  return (
    <div className="mt-4 space-y-4">
      <div className="rounded-lg border border-[var(--color-rule)] bg-[var(--color-sheet)] p-4">
        <p className="text-[13px] text-[var(--color-ink)]">
          <span className="font-semibold">{fileName}</span>
          {resolved.hole ? (
            <>
              {" → "}
              {resolved.hole.holeId}
              <span className="text-[var(--color-ink-muted)]">
                {" "}
                ({resolved.project?.projectId})
              </span>
            </>
          ) : (
            <span className="text-[var(--color-ink-muted)]">
              {" "}
              — no matching drillhole
            </span>
          )}
        </p>
      </div>

      {/* Problems, worst first. */}
      {blockers.length > 0 && (
        <StatusBanner tone="error">
          <span className="font-semibold">
            <LocalizedText messageKey="ui.thisFileCannotBeImported" /></span>
          <ul className="mt-1 list-disc space-y-0.5 pl-4">
            {blockers.map((issue, index) => (
              <li key={index}>{issue.message}</li>
            ))}
          </ul>
        </StatusBanner>
      )}

      {(warnings.length > 0 || notes.length > 0) && (
        <div className="rounded-lg border border-[var(--color-rule)] bg-[var(--color-sheet)]">
          <div className="flex items-center justify-between gap-3 border-b border-[var(--color-rule)] px-4 py-2">
            <span className="text-[12px] font-semibold text-[var(--color-ink)]">
              {unresolvedCount === 0
                ? "Everything matched"
                : `${unresolvedCount} value${unresolvedCount === 1 ? "" : "s"} to decide`}
            </span>

            <span className="text-[11px] text-[var(--color-ink-muted)]">
              <LocalizedText messageKey="ui.correctionsApplyToThisImportOnly" /></span>
          </div>

          <ul className="max-h-[360px] divide-y divide-[var(--color-rule)] overflow-y-auto">
            {[...warnings, ...notes].map((issue) => (
              <li
                key={issue.key}
                className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5 text-[12px]"
              >
                <span
                  className={`
                    shrink-0 rounded px-1.5 py-0.5 text-[10px]
                    font-semibold uppercase
                    ${
                      issue.corrected
                        ? "bg-emerald-100 text-emerald-800"
                        : issue.severity === "warning"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-slate-100 text-slate-600"
                    }
                  `}
                >
                  {issue.corrected
                    ? "Set"
                    : issue.severity === "warning"
                      ? "Unmatched"
                      : "Check"}
                </span>

                <span className="min-w-[180px] flex-1">
                  <span className="font-medium text-[var(--color-ink)]">
                    {issue.sheet} · {issue.field}
                  </span>
                  <span className="block text-[var(--color-ink-muted)]">
                    {issue.message}
                  </span>
                </span>

                {/*
                  A field with candidates is corrected here
                  rather than by editing the workbook and
                  importing again.
                */}
                {issue.options && (
                  <select
                    value={
                      overrides[issue.key] ?? issue.resolvedId ?? ""
                    }
                    onChange={(event) =>
                      correct(issue.key, event.target.value)
                    }
                    disabled={isSaving}
                    className="
                      h-8 min-w-[200px] rounded-md border
                      border-[var(--color-rule)]
                      bg-[var(--color-sheet)] px-2 text-[12px]
                      text-[var(--color-ink)]
                      focus:border-[var(--color-accent)]
                    "
                  >
                    <option value=""><LocalizedText messageKey="ui.leaveEmpty" /></option>

                    {issue.options.map((option) => (
                      <option key={option.id} value={option.id}>
                        {option.name}
                      </option>
                    ))}
                  </select>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* What to write. */}
      {resolved.canImport && (
        <div className="rounded-lg border border-[var(--color-rule)] bg-[var(--color-sheet)]">
          <div className="border-b border-[var(--color-rule)] px-4 py-2 text-[12px] font-semibold text-[var(--color-ink)]">
            <LocalizedText messageKey="ui.whatToImport" /></div>

          <ul className="divide-y divide-[var(--color-rule)]">
            {targets.map((item) => (
              <li
                key={item.target}
                className="flex items-center gap-3 px-4 py-2.5 text-[12px]"
              >
                <input
                  type="checkbox"
                  checked={item.selected}
                  disabled={!item.inFile || isSaving}
                  onChange={() => toggleTarget(item.target)}
                  className="h-4 w-4 accent-[var(--color-accent)] disabled:opacity-40"
                />

                <span className="flex-1 text-[var(--color-ink)]">
                  {TARGET_LABEL[item.target as ImportTarget]}
                </span>

                {!item.inFile ? (
                  <span className="text-[var(--color-ink-faint)]">
                    <LocalizedText messageKey="ui.notInThisFile" /></span>
                ) : item.existing ? (
                  <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-amber-800">
                    <LocalizedText messageKey="ui.wouldOverwrite" /></span>
                ) : (
                  <span className="text-[var(--color-ink-muted)]">
                    <LocalizedText messageKey="ui.new" /></span>
                )}
              </li>
            ))}
          </ul>

          <div className="flex items-center justify-between gap-3 border-t border-[var(--color-rule)] px-4 py-3">
            <p className="text-[11px] text-[var(--color-ink-muted)]">
              <LocalizedText messageKey="ui.anythingAlreadyRecordedStartsUntickedTickIt" /></p>

            <Button
              onClick={() => void save()}
              disabled={chosenCount === 0 || isSaving}
            >
              {isSaving
                ? "Importing…"
                : `Import ${chosenCount} sheet${chosenCount === 1 ? "" : "s"}`}
            </Button>
          </div>
        </div>
      )}

      {outcomes && (
        <StatusBanner
          tone={outcomes.every((o) => o.ok) ? "success" : "error"}
        >
          <ul className="space-y-0.5">
            {outcomes.map((outcome) => (
              <li key={outcome.target}>
                {TARGET_LABEL[outcome.target]}:{" "}
                {outcome.ok ? "imported" : `failed — ${outcome.message}`}
              </li>
            ))}
          </ul>
        </StatusBanner>
      )}
    </div>
  );
}
