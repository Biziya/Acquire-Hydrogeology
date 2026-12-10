import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
import { useTranslation } from "#shared/i18n/useTranslation.ts";
import { useEffect, useMemo, useState } from "react";

import type {
  LithologyLayer,
  LithologyType,
} from "../../types/lithology.types";
import { createId } from "#shared/utils/createId.ts";
import { NumericInput } from "#shared/form/NumericInput.tsx";
import { Button } from "#shared/ui/Button.tsx";
import { validateIntervals } from "#shared/utils/intervalValidation.ts";

interface Props {
  layers: LithologyLayer[];
  onChange: (layers: LithologyLayer[]) => void;
  maxDepth?: number | null;
  maxDepthLabel?: string;
  /** Called whenever the editor's blocking-error state changes. */
  onValidityChange?: (isValid: boolean) => void;
}

const lithologyOptions: { value: LithologyType; label: string }[] = [
  { value: "sand", label: "Sand" },
  { value: "clay", label: "Clay" },
  { value: "mineralizedSand", label: "Mineralized sand" },
];

/** The database column holds 1000 characters (TC-DRIL-411). */
const DESCRIPTION_MAX = 1000;

const FIELD_CLASS =
  "h-9 w-full rounded-md border border-[var(--color-rule)] bg-[var(--color-sheet)] " +
  "px-2 text-sm text-[var(--color-ink)] tabular " +
  "focus:border-[var(--color-accent)] " +
  "disabled:cursor-not-allowed disabled:bg-[var(--color-sheet-sunken)]";

export function LithologyLayerEditor({
  layers,
  onChange,
  maxDepth,
  maxDepthLabel = "final drilled depth",
  onValidityChange,
}: Props) {
  const { t } = useTranslation();
  const [collapsedIds, setCollapsedIds] = useState<string[]>(() =>
    layers.map((layer) => layer.id),
  );

  /*
   * The old editor checked one rule: whether a layer went past the
   * final depth. Everything else passed silently — a reversed interval
   * was simply not drawn, an overlap blanked the whole log, and a
   * half-filled layer saved with a blank depth (TC-DRIL-310 to 313).
   */
  const validation = useMemo(
    () =>
      validateIntervals(
        layers.map((layer) => ({
          id: layer.id,
          fromDepth: layer.fromDepth,
          toDepth: layer.toDepth,
          label: getLithologyLabel(layer.lithologyType),
        })),
        {
          maxDepth,
          maxDepthLabel,
          itemLabel: "layer",
          // Overlaps warn rather than block: the hydrogeologist has not
          // ruled on whether they are ever legitimate (TC-DRIL-313).
          overlapSeverity: "warning",
        },
      ),
    [layers, maxDepth, maxDepthLabel],
  );

  useEffect(() => {
    onValidityChange?.(validation.canSave);
  }, [validation.canSave, onValidityChange]);

  function isCollapsed(id: string) {
    return collapsedIds.includes(id);
  }

  function toggleCollapsed(id: string) {
    setCollapsedIds((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    );
  }

  function updateLayer<K extends keyof LithologyLayer>(
    id: string,
    field: K,
    value: LithologyLayer[K],
  ) {
    onChange(
      layers.map((layer) =>
        layer.id === id ? { ...layer, [field]: value } : layer,
      ),
    );
  }

  function addLayer() {
    /*
     * A log is a continuous column: each layer starts where the one
     * above it stopped. Typing that number again for every layer is
     * both tedious and the easiest way to introduce a gap or an
     * overlap, which the validator would then have to complain about.
     *
     * The previous layer is the last in the list, because layers are
     * appended rather than prepended. Its To depth is only carried over
     * when it is actually filled in; a half-entered layer above leaves
     * the new From blank rather than seeding it with a guess.
     */
    const previousLayer = layers[layers.length - 1];

    const newLayer: LithologyLayer = {
      id: createId(),
      drillHoleId: "",
      fromDepth: previousLayer?.toDepth ?? null,
      toDepth: null,
      lithologyType: "sand",
      description: "",
    };

    onChange([...layers, newLayer]);
    setCollapsedIds((current) => current.filter((id) => id !== newLayer.id));
  }

  function removeLayer(id: string) {
    onChange(layers.filter((layer) => layer.id !== id));
    setCollapsedIds((current) => current.filter((item) => item !== id));
  }

  function getLithologyLabel(type: LithologyType) {
    return (
      lithologyOptions.find((option) => option.value === type)?.label ?? type
    );
  }

  function formatRange(layer: LithologyLayer) {
    const from = layer.fromDepth ?? "?";
    const to = layer.toDepth ?? "?";

    return `${from} – ${to} m`;
  }

  return (
    <div className="flex max-h-[calc(100vh-48px)] flex-col rounded-lg border border-[var(--color-rule)] bg-[var(--color-sheet)] print:hidden">
      <div className="flex items-start justify-between gap-3 border-b border-[var(--color-rule)] px-4 py-3">
        <div className="min-w-0">
          <h2 className="text-[13px] font-semibold leading-none text-[var(--color-ink)]">
            <LocalizedText messageKey="ui.lithologicalLayers" /></h2>

          <p className="mt-1.5 text-[11px] leading-snug text-[var(--color-ink-faint)]">
            {layers.length === 0
              ? t("dynamic.layersEmpty")
              : t("dynamic.layersCount", { count: layers.length })}
          </p>
        </div>

        <Button size="sm" variant="secondary" onClick={addLayer}>
          <LocalizedText messageKey="ui.addLayer" /></Button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        {layers.length === 0 ? (
          <p className="px-1 py-8 text-center text-[12px] text-[var(--color-ink-faint)]">
            <LocalizedText messageKey="ui.chooseAddLayerToRecordTheFirst" /></p>
        ) : (
          <div className="space-y-2">
            {layers.map((layer, index) => {
              const collapsed = isCollapsed(layer.id);
              const issues = validation.issuesById.get(layer.id) ?? [];

              const hasError = issues.some(
                (issue) => issue.severity === "error",
              );
              const hasWarning = issues.some(
                (issue) => issue.severity === "warning",
              );

              const edgeClass = hasError
                ? "border-[color-mix(in_srgb,var(--color-danger)_45%,white)]"
                : hasWarning
                  ? "border-[color-mix(in_srgb,var(--color-amber)_45%,white)]"
                  : "border-[var(--color-rule)]";

              return (
                <div
                  key={layer.id}
                  className={`overflow-hidden rounded-md border bg-[var(--color-sheet-sunken)] ${edgeClass}`}
                >
                  <div className="flex items-start gap-2 border-b border-[var(--color-rule)] bg-[var(--color-sheet)] px-3 py-2">
                    <button
                      type="button"
                      onClick={() => toggleCollapsed(layer.id)}
                      aria-expanded={!collapsed}
                      className="flex min-w-0 flex-1 items-start gap-2 text-left"
                    >
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded bg-[var(--color-sheet-sunken)] text-[11px] font-semibold tabular text-[var(--color-ink-muted)]">
                        {index + 1}
                      </span>

                      <div className="min-w-0">
                        <div className="truncate text-[12px] font-semibold text-[var(--color-ink)]">
                          <span className="tabular">{formatRange(layer)}</span>
                          <span className="font-normal text-[var(--color-ink-faint)]">
                            {" · "}
                            {getLithologyLabel(layer.lithologyType)}
                          </span>
                        </div>

                        <div className="truncate text-[11px] text-[var(--color-ink-faint)]">
                          {layer.description || "No description"}
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleCollapsed(layer.id)}
                      className="rounded px-1.5 py-1 text-[11px] font-medium text-[var(--color-ink-muted)] hover:bg-[var(--color-sheet-sunken)]"
                    >
                      {collapsed ? t("dynamic.expand") : t("dynamic.collapse")}
                    </button>

                    <button
                      type="button"
                      onClick={() => removeLayer(layer.id)}
                      className="rounded px-1.5 py-1 text-[11px] font-medium text-[var(--color-danger)] hover:bg-[var(--color-danger-soft)]"
                    >
                      <LocalizedText messageKey="completion.delete" /></button>
                  </div>

                  {/*
                    Messages sit on the card whether or not it is open,
                    so a collapsed layer cannot hide the reason Save is
                    disabled.
                  */}
                  {issues.length > 0 && (
                    <ul className="space-y-0.5 border-b border-[var(--color-rule)] px-3 py-1.5">
                      {issues.map((issue, issueIndex) => (
                        <li
                          key={issueIndex}
                          className={`text-[11px] leading-snug ${
                            issue.severity === "error"
                              ? "text-[var(--color-danger)]"
                              : "text-[var(--color-amber)]"
                          }`}
                        >
                          {issue.message}
                        </li>
                      ))}
                    </ul>
                  )}

                  {!collapsed && (
                    <div className="p-3">
                      <div className="grid grid-cols-[5rem_5rem_1fr] gap-2">
                        <NumericInput
                          value={layer.fromDepth}
                          min={0}
                          aria-label={`Layer ${index + 1} from depth`}
                          aria-invalid={hasError}
                          onChange={(value) =>
                            updateLayer(layer.id, "fromDepth", value)
                          }
                          placeholder={t("sheet.from")}
                          className={FIELD_CLASS}
                        />

                        <NumericInput
                          value={layer.toDepth}
                          min={0}
                          aria-label={`Layer ${index + 1} to depth`}
                          aria-invalid={hasError}
                          onChange={(value) =>
                            updateLayer(layer.id, "toDepth", value)
                          }
                          placeholder={t("sheet.to")}
                          className={FIELD_CLASS}
                        />

                        <select
                          value={layer.lithologyType}
                          aria-label={`Layer ${index + 1} type`}
                          onChange={(event) =>
                            updateLayer(
                              layer.id,
                              "lithologyType",
                              event.target.value as LithologyType,
                            )
                          }
                          className={FIELD_CLASS}
                        >
                          {lithologyOptions.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <textarea
                        value={layer.description}
                        maxLength={DESCRIPTION_MAX}
                        onChange={(event) =>
                          updateLayer(
                            layer.id,
                            "description",
                            event.target.value,
                          )
                        }
                        placeholder={t("ui.description")}
                        rows={2}
                        className="mt-2 w-full resize-none rounded-md border border-[var(--color-rule)] bg-[var(--color-sheet)] px-2 py-2 text-sm text-[var(--color-ink)] focus:border-[var(--color-accent)]"
                      />

                      {layer.description.length > DESCRIPTION_MAX - 100 && (
                        <p className="mt-1 text-right text-[11px] tabular text-[var(--color-ink-faint)]">
                          {layer.description.length} / {DESCRIPTION_MAX}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
