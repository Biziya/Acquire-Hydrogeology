import { useEffect, useMemo, useState } from "react";
import type { Project } from "#shared/types/common.types.ts";
import { buildHoleOptions } from "#shared/utils/holeOptions.ts";
import { fetchSavedWellcadFields, saveWellcadFields } from "../../api/wellcadImport.api";
import type { SavedWellcadFields } from "../../api/wellcadImport.api";
import { wellcadIdsMatch } from "../../utils/wellcad/wellIdMatch";
import {
  WELLCAD_FIELD_LABELS,
  parseWellcadWcl,
  type WellcadFieldKey,
  type WellcadPreview,
} from "../../utils/wellcad/parseWellcadWcl";
import { Button } from "#shared/ui/Button.tsx";
import { StatusBanner } from "#shared/ui/StatusBanner.tsx";

type Props = { projects: Project[] };

/** Import selected .WCL depths independently of Input Report creation. */
export function WellcadImportPanel({ projects }: Props) {
  const [fileName, setFileName] = useState("");
  const [preview, setPreview] = useState<WellcadPreview | null>(null);
  const [selected, setSelected] = useState<WellcadFieldKey[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [previouslySaved, setPreviouslySaved] = useState<SavedWellcadFields | null>(null);

  const matchingHoles = useMemo(
    () => preview?.wellId
      ? buildHoleOptions(projects).filter(({ hole }) => wellcadIdsMatch(preview.wellId, hole.holeId))
      : [],
    [preview, projects],
  );
  // Never guess a target when the name belongs to two different projects.
  const matchedHole = matchingHoles.length === 1 ? matchingHoles[0] : null;
  const targetHoleId = matchedHole?.hole.holeId ?? "";
  const canSave = Boolean(preview?.wellId && targetHoleId && selected.length > 0 && !saving && !loading);

  useEffect(() => {
    if (!targetHoleId) {
      setPreviouslySaved(null);
      return;
    }
    let cancelled = false;
    setPreviouslySaved(null);
    // Existing imported measurements are informative, never a prerequisite for Save.
    fetchSavedWellcadFields(targetHoleId)
      .then((saved) => { if (!cancelled) setPreviouslySaved(saved); })
      .catch(() => { if (!cancelled) setPreviouslySaved(null); });
    return () => { cancelled = true; };
  }, [targetHoleId]);

  async function readFile(file: File | undefined) {
    if (!file) return;
    setFileName(file.name);
    setPreview(null);
    setSelected([]);
    setPreviouslySaved(null);
    setSuccess(null);
    setError(null);
    setLoading(true);
    try {
      if (!file.name.toLowerCase().endsWith(".wcl")) {
        throw new Error("Choose a WellCAD .WCL document (not a .WDT template or PDF).");
      }
      if (file.size > 20 * 1024 * 1024) {
        throw new Error("WCL file exceeds the 20 MB preview limit.");
      }
      setPreview(parseWellcadWcl(new Uint8Array(await file.arrayBuffer())));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The file could not be read.");
    } finally {
      setLoading(false);
    }
  }

  function toggleField(field: WellcadFieldKey) {
    setSelected((prior) => prior.includes(field)
      ? prior.filter((item) => item !== field)
      : [...prior, field]);
    setSuccess(null);
  }

  async function save() {
    if (!canSave || !preview?.wellId || !targetHoleId) return;
    const fields: Partial<Record<WellcadFieldKey, number>> = {};
    for (const candidate of preview.candidates) {
      if (selected.includes(candidate.field)) fields[candidate.field] = candidate.value;
    }
    if (Object.keys(fields).length !== selected.length) return;
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const saved = await saveWellcadFields(targetHoleId, preview.wellId, fileName, fields);
      setPreviouslySaved(saved);
      setSelected([]);
      setSuccess(saved.inputReportUpdated
        ? `Saved ${Object.keys(fields).length} WellCAD field(s) for ${targetHoleId} and updated the existing Input Report.`
        : `Saved ${Object.keys(fields).length} WellCAD field(s) for ${targetHoleId}. You can create the Input Report later.`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "WellCAD save failed.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="space-y-3 rounded-lg border border-[var(--color-rule)] bg-[var(--color-sheet)] p-4">
      <div>
        <h2 className="text-[13px] font-semibold text-[var(--color-ink)]">WellCAD WCL importer</h2>
        <p className="mt-1 text-[12px] text-[var(--color-ink-muted)]">
          Review depth values, choose the fields to save, then save them for the matched drillhole.
          An Input Report is not required; a new report can use these saved depths later.
        </p>
      </div>
      <label className="inline-flex cursor-pointer items-center gap-3 text-[12px]">
        <span className="rounded-md border border-[var(--color-rule)] px-3 py-2 font-semibold">Choose .WCL file</span>
        <input
          type="file"
          accept=".wcl,.WCL"
          aria-label="Choose WellCAD WCL file"
          className="max-w-[220px] text-[11px]"
          disabled={loading || saving}
          onChange={(event) => { void readFile(event.target.files?.[0]); event.currentTarget.value = ""; }}
        />
      </label>
      {loading && <p className="text-[12px]">Reading WellCAD file…</p>}
      {fileName && <p className="text-[12px]">File: <strong>{fileName}</strong></p>}
      {error && <StatusBanner tone="error">{error}</StatusBanner>}
      {success && <StatusBanner tone="success">{success}</StatusBanner>}
      {preview && (
        <div className="space-y-3">
          <div className="rounded-md bg-slate-50 p-3 text-[12px]">
            <p>WCL report WELL ID: <strong>{preview.wellId ?? "Unresolved"}</strong></p>
            <p>HydroWorkspace well (one trailing _ ignored): <strong>
              {matchedHole ? `${matchedHole.hole.holeId} (${matchedHole.project.projectId})`
                : matchingHoles.length > 1 ? "Ambiguous: more than one matching drillhole"
                : "No matching drillhole"}
            </strong></p>
            {previouslySaved && <p>Previously saved WellCAD file: <strong>{previouslySaved.sourceFileName}</strong></p>}
            {!matchedHole && (
              <p className="mt-2 text-amber-800">
                {matchingHoles.length > 1
                  ? "More than one drillhole matches this file. Import is blocked to prevent saving to the wrong well."
                  : "No HydroWorkspace drillhole matches this file. Import is blocked until the drillhole appears in the project list."}
              </p>
            )}
          </div>

          {preview.facts.length > 0 && (
            <details className="rounded-md border border-[var(--color-rule)] p-3 text-[12px]">
              <summary className="cursor-pointer font-semibold">Other WCL facts (preview only)</summary>
              <dl className="mt-2 grid gap-1 sm:grid-cols-2">
                {preview.facts.map((fact) => (
                  <div key={fact.label}><dt className="text-[var(--color-ink-muted)]">{fact.label}</dt>
                    <dd>{fact.value}</dd></div>
                ))}
              </dl>
            </details>
          )}

          <div className="overflow-x-auto rounded-md border border-[var(--color-rule)]">
            <table className="w-full text-left text-[12px]">
              <thead className="border-b border-[var(--color-rule)] bg-slate-50">
                <tr><th className="p-2">Use</th><th className="p-2">Field</th>
                  <th className="p-2">WCL value</th><th className="p-2">Previously saved</th>
                  <th className="p-2">Source</th></tr>
              </thead>
              <tbody>
                {preview.candidates.map((item) => (
                  <tr key={item.field} className="border-b border-[var(--color-rule)] last:border-0">
                    <td className="p-2"><input
                      type="checkbox" aria-label={`Import ${WELLCAD_FIELD_LABELS[item.field]}`}
                      checked={selected.includes(item.field)} disabled={saving}
                      onChange={() => toggleField(item.field)}
                    /></td>
                    <td className="p-2">{WELLCAD_FIELD_LABELS[item.field]}</td>
                    <td className="p-2 font-semibold tabular-nums">{item.value} m</td>
                    <td className="p-2 tabular-nums">{previouslySaved?.fields[item.field] ?? "—"}</td>
                    <td className="p-2">{item.source}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {preview.warnings.length > 0 && (
            <ul className="list-disc space-y-1 pl-5 text-[11px] text-[var(--color-ink-muted)]">
              {preview.warnings.map((warning) => <li key={warning}>{warning}</li>)}
            </ul>
          )}

          <div className="flex justify-end">
            <Button variant="primary" disabled={!canSave} onClick={() => void save()}>
              {saving ? "Saving…" : `Save ${selected.length} selected field(s)`}
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
