import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
import { useTranslation } from "#shared/i18n/useTranslation.ts";

import { Button } from "#shared/ui/Button.tsx";
import { StatusBanner, EmptyState } from "#shared/ui/StatusBanner.tsx";

import { useReferenceTableEditor } from "./hooks/useReferenceTableEditor";
import { ReferenceTableGrid } from "./components/ReferenceTableGrid";

/**
 * The masterfile's 99_Reference_Tables sheet, editable.
 *
 * Nothing here is hard-coded: the backend's registry describes every
 * table and its columns, and the editor is built from that. A lookup
 * added to the registry appears here with no change to this file, which
 * is the point — there are two dozen of these tables and they differ
 * only in their columns.
 */

export function ReferenceTablesPage() {
  const { t } = useTranslation();
  const {
    definitions,
    group,
    setGroup,
    activeKey,
    setActiveKey,
    rows,
    lookupRows,
    isLoadingDefinitions,
    isLoadingRows,
    loadError,
    status,
    groups,
    inGroup,
    active,
    isDirty,
    keyOf,
    updateCell,
    addRow,
    removeRow,
    handleSave,
    handleRevert,
  } = useReferenceTableEditor();

  const canAdd = active !== undefined && active.readOnlyReason === null;

  return (
    <div className="min-h-screen bg-[var(--color-page)]">
      <header
        className={`sticky top-0 z-10 border-b bg-[var(--color-sheet)]/95 backdrop-blur print:hidden ${
          isDirty
            ? "border-[var(--color-amber)] shadow-[inset_0_3px_0_0_var(--color-amber)]"
            : "border-[var(--color-rule)]"
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 px-4 py-3 sm:px-6">
          <div className="min-w-0">
            <h1 className="text-[15px] font-semibold leading-none text-[var(--color-ink)]">
              <LocalizedText messageKey="ui.referenceTables" /></h1>

            <p className="mt-1.5 text-[12px] leading-none text-[var(--color-ink-muted)]">
              {isDirty
                ? "Editing. Changes are not saved until you save them."
                : "Every list and constant the sheets look up."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="primary"
              size="sm"
              onClick={handleSave}
              disabled={!isDirty || status.kind === "saving"}
            >
              {status.kind === "saving" ? t("dynamic.saveProgress") : t("dynamic.saveChanges")}
            </Button>

            <Button
              variant="quiet"
              size="sm"
              onClick={handleRevert}
              disabled={!isDirty || status.kind === "saving"}
            >
              <LocalizedText messageKey="ui.revert" /></Button>
          </div>
        </div>

        <nav className="flex flex-wrap gap-1 px-4 pb-3 sm:px-6">
          {groups.map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => {
                if (isDirty) return;
                setGroup(name);
                const first = definitions.find(
                  (definition) => definition.group === name,
                );
                setActiveKey(first?.key ?? null);
              }}
              disabled={isDirty}
              title={isDirty ? "Save or revert first." : undefined}
              className={`rounded-md px-3 py-1.5 text-[12px] font-medium disabled:opacity-45 ${
                group === name
                  ? "bg-[var(--color-accent)] text-white"
                  : "text-[var(--color-ink-muted)] hover:bg-[var(--color-sheet-sunken)]"
              }`}
            >
              {name}
            </button>
          ))}
        </nav>
      </header>

      <div className="mx-auto flex max-w-[1200px] flex-col gap-4 px-4 py-5 sm:px-6 lg:flex-row">
        {/* Which table in this group */}
        <aside className="w-full shrink-0 lg:w-56">
          <div className="overflow-hidden rounded-lg border border-[var(--color-rule)] bg-[var(--color-sheet)]">
            {inGroup.map((definition) => (
              <button
                key={definition.key}
                type="button"
                onClick={() => {
                  if (isDirty) return;
                  setActiveKey(definition.key);
                }}
                disabled={isDirty && definition.key !== activeKey}
                className={`block w-full border-b border-[var(--color-rule)] px-3 py-2 text-left text-[12px] last:border-b-0 disabled:opacity-45 ${
                  definition.key === activeKey
                    ? "bg-[var(--color-accent-soft)] font-semibold text-[var(--color-ink)]"
                    : "text-[var(--color-ink-muted)] hover:bg-[var(--color-sheet-sunken)]"
                }`}
              >
                {definition.title}
              </button>
            ))}
          </div>
        </aside>

        <main className="min-w-0 flex-1">
          {isLoadingDefinitions && (
            <StatusBanner tone="info"><LocalizedText messageKey="ui.loadingReferenceTables" /></StatusBanner>
          )}

          {loadError && <StatusBanner tone="error">{loadError}</StatusBanner>}

          {/*
            No definitions at all means the API found none of the
            registry's tables in this database, which is what a pending
            migration looks like.
          */}
          {!isLoadingDefinitions && !loadError && definitions.length === 0 && (
            <StatusBanner tone="warning">
              <LocalizedText messageKey="ui.noReferenceTablesAreAvailableTheDatabase" /></StatusBanner>
          )}

          {status.kind === "saved" && (
            <StatusBanner tone="success">{status.message}</StatusBanner>
          )}

          {status.kind === "error" && (
            <StatusBanner
              tone="error"
              action={{ label: t("dynamic.referenceTryAgain"), onClick: () => void handleSave() }}
            >
              {status.message}
            </StatusBanner>
          )}

          {active && (
            <section className="overflow-hidden rounded-lg border border-[var(--color-rule)] bg-[var(--color-sheet)]">
              <div className="border-t-2 border-[var(--color-ink)]" />

              <header className="flex flex-wrap items-baseline justify-between gap-3 px-4 pb-2 pt-3">
                <div className="min-w-0">
                  <h2 className="text-[13px] font-semibold text-[var(--color-ink)]">
                    {active.title}
                  </h2>

                  <p className="mt-0.5 text-[11px] text-[var(--color-ink-faint)]">
                    dbo.{active.table}
                    {!active.allowDelete &&
                      " · rows are referenced elsewhere, so they can be edited but not removed"}
                  </p>
                </div>

                {canAdd && (
                  <Button size="sm" variant="secondary" onClick={addRow}>
                    <LocalizedText messageKey="ui.addRow" /></Button>
                )}
              </header>

              {active.readOnlyReason && (
                <p className="border-t border-[var(--color-rule)] bg-[var(--color-sheet-sunken)] px-4 py-2 text-[11px] text-[var(--color-ink-muted)]">
                  {active.readOnlyReason}
                </p>
              )}

              <div className="scroll-x border-t border-[var(--color-rule)]">
                {isLoadingRows ? (
                  <p className="px-4 py-8 text-center text-[12px] text-[var(--color-ink-faint)]">
                    <LocalizedText messageKey="ui.loading2" /></p>
                ) : rows.length === 0 ? (
                  <EmptyState title={t("ui.noRowsYet")}>
                    {canAdd
                      ? "Choose Add row to create the first one."
                      : "This table is empty."}
                  </EmptyState>
                ) : (
                  <ReferenceTableGrid
                    active={active}
                    rows={rows}
                    definitions={definitions}
                    lookupRows={lookupRows}
                    keyOf={keyOf}
                    updateCell={updateCell}
                    removeRow={removeRow}
                  />
                )}
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
