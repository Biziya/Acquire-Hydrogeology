import { useCallback, useRef, useState } from "react";

import { saveGeneralInfo } from "#features/general-info/api.ts";
import { updateTubingInstruction } from "#features/tubing-instruction/api.ts";
import { updateInputReport } from "#features/input-report/api.ts";
import { updateLogCompletion } from "#features/log-completion/api.ts";
import { updateCaliperLog } from "#features/caliper/api.ts";

import { fetchGeneralInfo } from "#features/general-info/api.ts";
import { fetchTubingInstruction } from "#features/tubing-instruction/api.ts";
import { fetchInputReport } from "#features/input-report/api.ts";
import { fetchLogCompletion } from "#features/log-completion/api.ts";
import { fetchCaliperLog } from "#features/caliper/api.ts";

import type { resolveMasterfile } from "../utils/resolveMasterfile";

import type {
  ImportOverrides,
  MasterfileReference,
  ResolvedMasterfile,
} from "../utils/resolve/types";

import type { ParsedMasterfile } from "../utils/masterfileTypes";

import type { Project } from "#shared/types/common.types.ts";

/** The sheets an import can write, in the order it writes them. */
export const IMPORT_TARGETS = [
  "generalInfo",
  "tubing",
  "inputReport",
  "logCompletion",
  "caliper",
] as const;

export type ImportTarget = (typeof IMPORT_TARGETS)[number];

export const TARGET_LABEL: Record<ImportTarget, string> = {
  generalInfo: "General Info",
  tubing: "Tubing Instruction",
  inputReport: "Input Report",
  logCompletion: "Log Completion",
  caliper: "Caliper",
};

/** What the file carries, and what the hole already has. */
export type TargetState = {
  target: ImportTarget;
  /** The file has something to write here. */
  inFile: boolean;
  /** The hole already holds a record here, which importing would replace. */
  existing: boolean;
  /** Whether the user has chosen to write it. */
  selected: boolean;
};

export type SaveOutcome = {
  target: ImportTarget;
  ok: boolean;
  message?: string;
};

export function useMasterfileImport() {
  const [fileName, setFileName] = useState<string | null>(null);
  const [resolved, setResolved] = useState<ResolvedMasterfile | null>(null);
  const [targets, setTargets] = useState<TargetState[]>([]);

  /*
   * The parse is kept so a correction can re-resolve from it. Reading
   * the file again would be wasteful, and patching the models in place
   * would let them drift out of step with the issue list.
   */
  const [parsed, setParsed] = useState<ParsedMasterfile | null>(null);
  const [context, setContext] = useState<{
    reference: MasterfileReference;
    projects: Project[];
  } | null>(null);

  const [overrides, setOverrides] = useState<ImportOverrides>({});

  const [isReading, setIsReading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [outcomes, setOutcomes] = useState<SaveOutcome[] | null>(null);

  /*
   * The workbook reader (with its zip library), parser and resolver are
   * loaded when a file is picked, not with the page. The resolver is kept
   * for corrections, which can only happen once a file has been read.
   */
  const resolverRef = useRef<typeof resolveMasterfile | null>(null);

  const reset = useCallback(() => {
    setFileName(null);
    setResolved(null);
    setTargets([]);
    setParsed(null);
    setContext(null);
    setOverrides({});
    setError(null);
    setOutcomes(null);
  }, []);

  /**
   * Reads a file, resolves it, and checks what the hole already holds.
   *
   * The existing-record check is what makes the overwrite question
   * answerable: a sheet that would replace something is shown as such
   * and starts unticked, so nothing is overwritten by simply clicking
   * through.
   */
  const readFile = useCallback(
    async (
      file: File,
      reference: MasterfileReference,
      projects: Project[],
    ) => {
      setIsReading(true);
      setError(null);
      setOutcomes(null);
      setFileName(file.name);
      setOverrides({});

      try {
        const [
          { readWorkbookGrid },
          { parseMasterfile },
          { resolveMasterfile },
        ] = await Promise.all([
          import("../utils/readWorkbook.ts"),
          import("../utils/parseMasterfile.ts"),
          import("../utils/resolveMasterfile.ts"),
        ]);
        resolverRef.current = resolveMasterfile;

        const bytes = new Uint8Array(await file.arrayBuffer());

        const parsedFile = parseMasterfile(readWorkbookGrid(bytes));

        const result = resolveMasterfile(parsedFile, reference, projects);

        setParsed(parsedFile);
        setContext({ reference, projects });
        setResolved(result);

        const holeId = result.hole?.holeId ?? null;

        const existing = holeId
          ? await Promise.all([
              fetchGeneralInfo(holeId).catch(() => null),
              fetchTubingInstruction(holeId).catch(() => null),
              fetchInputReport(holeId).catch(() => null),
              fetchLogCompletion(holeId).catch(() => null),
              fetchCaliperLog(holeId).catch(() => null),
            ])
          : [null, null, null, null, null];

        const present: Record<ImportTarget, boolean> = {
          generalInfo: result.generalInfo !== null,
          tubing:
            result.tubing !== null && result.tubing.intervals.length > 0,
          inputReport: result.inputReport !== null,
          logCompletion:
            result.logCompletion !== null &&
            result.logCompletion.entries.length > 0,
          caliper:
            result.caliper !== null && result.caliper.readings.length > 0,
        };

        setTargets(
          IMPORT_TARGETS.map((target, index) => {
            const inFile = present[target];
            const alreadyThere = existing[index] !== null;

            return {
              target,
              inFile,
              existing: alreadyThere,
              // Anything that would overwrite starts off, so replacing
              // stored work is always a deliberate tick.
              selected: inFile && !alreadyThere,
            };
          }),
        );
      } catch (caughtError) {
        setResolved(null);
        setTargets([]);
        setParsed(null);
        setContext(null);
        setError(
          caughtError instanceof Error
              ? caughtError.message
              : "That file could not be read.",
        );
      } finally {
        setIsReading(false);
      }
    },
    [],
  );

  /**
   * Records a correction and re-resolves.
   *
   * `id` of "" means the user chose to leave the field empty, which is
   * a different answer from never having been asked and is remembered
   * as such.
   */
  const correct = useCallback(
    (key: string, id: string) => {
      setOverrides((previous) => {
        const next = { ...previous, [key]: id };

        const resolveMasterfile = resolverRef.current;

        if (parsed && context && resolveMasterfile) {
          setResolved(
            resolveMasterfile(
              parsed,
              context.reference,
              context.projects,
              next,
            ),
          );
        }

        return next;
      });
    },
    [parsed, context],
  );

  const toggleTarget = useCallback((target: ImportTarget) => {
    setTargets((previous) =>
      previous.map((item) =>
        item.target === target && item.inFile
          ? { ...item, selected: !item.selected }
          : item,
      ),
    );
  }, []);

  /**
   * Writes the ticked sheets.
   *
   * Each sheet is saved on its own and its result recorded, so one
   * rejected payload costs that sheet rather than the whole import.
   */
  const save = useCallback(async () => {
    if (!resolved) return;

    setIsSaving(true);
    setOutcomes(null);

    const results: SaveOutcome[] = [];

    const chosen = new Set(
      targets.filter((item) => item.selected && item.inFile).map((i) => i.target),
    );

    const writers: Record<ImportTarget, () => Promise<unknown>> = {
      generalInfo: () => saveGeneralInfo(resolved.generalInfo!),
      tubing: () => updateTubingInstruction(resolved.tubing!),
      inputReport: () => updateInputReport(resolved.inputReport!),
      logCompletion: () => updateLogCompletion(resolved.logCompletion!),
      caliper: () => updateCaliperLog(resolved.caliper!),
    };

    for (const target of IMPORT_TARGETS) {
      if (!chosen.has(target)) continue;

      try {
        await writers[target]();
        results.push({ target, ok: true });
      } catch (caughtError) {
        results.push({
          target,
          ok: false,
          message:
            caughtError instanceof Error
              ? caughtError.message
              : "The save was rejected.",
        });
      }
    }

    setOutcomes(results);
    setIsSaving(false);
  }, [resolved, targets]);

  return {
    fileName,
    resolved,
    targets,
    isReading,
    isSaving,
    error,
    outcomes,
    overrides,
    correct,
    readFile,
    toggleTarget,
    save,
    reset,
  };
}
