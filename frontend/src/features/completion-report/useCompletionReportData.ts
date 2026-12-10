import { useTranslation } from "#shared/i18n/useTranslation.ts";
import { useMemo } from "react";

import { useCompletionInstruction } from "#features/completion-instruction/hooks/useCompletionInstruction.ts";
import { useInputReport } from "#features/input-report/useInputReport.ts";
import { useLogCompletion } from "#features/log-completion/hooks/useLogCompletion.ts";
import { useReference } from "#shared/hooks/useReference.ts";
import { useTubingInstruction } from "#features/tubing-instruction/hooks/useTubingInstruction.ts";
import { useSelectedHoleStore } from "#shared/store/useSelectedDrillholeStore.ts";

import {
  bagsByPhase,
  findPhaseByName,
  firstTimeOfPhase,
  hoursByCategory,
  hoursByPhase,
  lastTimeOfPhase,
  minTopDepthOfPhase,
  totalHoursByCategory,
  weightByPhase,
} from "#features/log-completion/utils/completionCalculations.ts";

import type { CompletionReportSheetData } from "./CompletionReportSheet";
import { formatCoordinate } from "#shared/utils/format.ts";
import { employeeNameById } from "#shared/utils/employeeName.ts";

/**
 * The four filling phases the report breaks out, in sheet order, each with
 * the instruction depth it is compared against and the logged depth from the
 * input report.
 */
/*
 * The fills are the workbook's own, resolved from its theme and tint
 * rather than picked by eye: Completion_Report colours each phase
 * block with a full-strength accent on the heading and the same accent
 * at 0.8 tint behind the tables.
 *
 *   Gravel      accent2  #ED7D31 / #FBE5D6
 *   Clay        accent6  #70AD47 / #E2F0D9
 *   Cement      lt2      #D0CECE / #F2F2F2
 *   Gel cement  accent1  #5B9BD5 / #DEEBF7
 */
const FILLING_BLOCKS = [
  {
    phaseName: "Gravel",
    headingKey: "sheet.phase1",
    subheadingKey: "sheet.gravel",
    headerFill: "#ED7D31",
    bodyFill: "#FBE5D6",
  },
  {
    phaseName: "Clay Plug",
    headingKey: "sheet.phase2",
    subheadingKey: "sheet.wetronit",
    headerFill: "#70AD47",
    bodyFill: "#E2F0D9",
  },
  {
    phaseName: "Cement",
    headingKey: "sheet.phase3",
    subheadingKey: "sheet.cement",
    headerFill: "#D0CECE",
    bodyFill: "#F2F2F2",
  },
  {
    phaseName: "Gel Cement",
    headingKey: "sheet.phase4",
    subheadingKey: "sheet.gelCement",
    headerFill: "#5B9BD5",
    bodyFill: "#DEEBF7",
  },
] as const;

/** Phases shown on their own rows beneath the geophysics total. */
const OPERATION_ROWS = [
  "Casing Run In Hole",
  "Injection Rods Run In Hole",
  "Water Circulation",
] as const;


/**
 * Everything the Completion Report page shows, loaded and assembled for
 * the selected hole: the printed sheet's data plus the load state the
 * page guards on.
 */
export function useCompletionReportData() {
  const { t } = useTranslation();
  const hole = useSelectedHoleStore((state) => state.hole);
  const project = useSelectedHoleStore((state) => state.project);
  const generalInfo = useSelectedHoleStore((state) => state.generalInfo);

  const { completionPhases, employees, subcontractors } = useReference();

  const {
    activeLog,
    derivedEntries,
    isLoading: isLogLoading,
    isMissing: isLogMissing,
    error: logError,
  } = useLogCompletion(hole?.holeId);

  const startDateTime = activeLog?.startDateTime ?? null;

  // TC-CR-802: a failed input report showed "-" as if nothing was logged.
  const { activeReport: inputReport, error: inputReportError } = useInputReport(
    hole?.holeId,
  );

  // The instruction sheets are what the "Target" and "instruction" columns
  // compare against. Both hooks load themselves from the hole id.
  const { activeCompletionInstruction } = useCompletionInstruction(
    hole?.holeId,
  );

  // TC-CR-803: the same for the screen instruction.
  const { activeTubingInstruction, error: tubingError } = useTubingInstruction(
    hole?.holeId,
  );

  const headCementPhase = findPhaseByName(completionPhases, "Head Cement");

  const headCementKg = weightByPhase(
    derivedEntries,
    headCementPhase?.id ?? null,
  );

  // Start comes from the log header; end is the last time recorded anywhere
  // on the sheet, which is the sheet's MAX over the To column.
  const endDateTime = useMemo(() => {
    const times = derivedEntries
      .map((entry) => entry.toDateTime)
      .filter((value): value is string => Boolean(value))
      .sort();

    return times[times.length - 1] ?? null;
  }, [derivedEntries]);

  const curingRows = hoursByCategory(
    derivedEntries,
    completionPhases,
    "Curing",
  );
  const standbyRows = hoursByCategory(
    derivedEntries,
    completionPhases,
    "Standby",
  );
  const geophysicRows = hoursByCategory(
    derivedEntries,
    completionPhases,
    "Geophysic",
  );

  const totalCuring = totalHoursByCategory(
    derivedEntries,
    completionPhases,
    "Curing",
  );
  const totalOtherStandby = totalHoursByCategory(
    derivedEntries,
    completionPhases,
    "Standby",
  );
  const totalGeophysic = totalHoursByCategory(
    derivedEntries,
    completionPhases,
    "Geophysic",
  );

  const subcontractorName =
    subcontractors.find((item) => item.id === generalInfo?.subContractorId)
      ?.name ?? "-";

  const hydrogeologistName =
    employeeNameById(employees, generalInfo?.hydrogeologistId) ||
    "-";

  const supervisorName =
    employeeNameById(employees, generalInfo?.supervisorId) ||
    "-";

  /**
   * Target depths come from the completion instruction's filling materials,
   * matched by material type. The sheet hardcodes cell references into that
   * sheet; matching by name survives rows being added or reordered.
   */
  function targetTopDepth(phaseName: string): number | null {
    const materials = activeCompletionInstruction?.fillingMaterials ?? [];

    const wanted = phaseName.toLowerCase().replace(/\s+/g, "");

    const match = materials.find(
      (material) =>
        material.materialType?.toLowerCase().replace(/\s+/g, "") === wanted,
    );

    return match?.fromDepth ?? null;
  }

  /** The "Logging" column: what the input report recorded for this filling. */
  function loggingTopDepth(phaseName: string): number | null {
    switch (phaseName) {
      case "Gravel":
        return inputReport?.gravelTopM ?? null;
      case "Clay Plug":
        return inputReport?.clayPlugTopM ?? null;
      case "Cement":
        return inputReport?.cementPlugTopM ?? null;
      default:
        // Gel cement is not logged separately on the WellCAD run.
        return null;
    }
  }

  /*
   * What the printed sheet needs, assembled from the same derivations
   * the screen uses. Built here rather than inside the sheet so the two
   * can never disagree about a number.
   */
  const sheetData: CompletionReportSheetData = {
    /*
     * The shared top band. Coordinates are formatted the same way every
     * other sheet formats them, so a hole reads identically wherever it
     * appears.
     */
    header: {
      projectNo: project?.projectId ?? "",
      wellNo: hole?.holeId ?? "",
      x: formatCoordinate(hole?.x),
      y: formatCoordinate(hole?.y),
      z: formatCoordinate(hole?.z),
      contractor: subcontractorName,
    },

    hydrogeologist: hydrogeologistName,
    supervisor: supervisorName,

    headCementKg,
    startDateTime,
    endDateTime,

    phases: FILLING_BLOCKS.map((block) => {
      const phase = findPhaseByName(completionPhases, block.phaseName);
      const phaseId = phase?.id ?? null;

      return {
        key: block.phaseName,
        heading: t(block.headingKey),
        subheading: t(block.subheadingKey),
        headerFill: block.headerFill,
        bodyFill: block.bodyFill,

        fromDateTime: firstTimeOfPhase(derivedEntries, phaseId),
        toDateTime: lastTimeOfPhase(derivedEntries, phaseId),
        durationHours: hoursByPhase(derivedEntries, phaseId),

        bags: bagsByPhase(derivedEntries, phaseId),
        weightKg: weightByPhase(derivedEntries, phaseId),

        targetTopM: targetTopDepth(block.phaseName),
        manualTopM: minTopDepthOfPhase(derivedEntries, phaseId),
        loggingTopM: loggingTopDepth(block.phaseName),
        // Gel cement is not picked out by the logging run, so the sheet
        // prints a slash there rather than an empty cell.
        hasLogging: block.phaseName !== "Gel Cement",
      };
    }),

    topScreenInstructionM: activeTubingInstruction?.screenTopDepth ?? null,
    bottomScreenInstructionM: activeTubingInstruction?.screenBottomDepth ?? null,
    topScreenRealisedM: inputReport?.topScreenRealisedM ?? null,
    bottomScreenRealisedM: inputReport?.bottomScreenRealisedM ?? null,

    totalStandbyHours: totalCuring + totalOtherStandby,
    totalOtherStandbyHours: totalOtherStandby,
    standbyRows: [...curingRows, ...standbyRows].map((row) => ({
      label: row.phase.name,
      hours: row.hours,
    })),

    totalGeophysicHours: totalGeophysic,
    geophysicRows: [
      ...geophysicRows.map((row) => ({
        label: row.phase.name,
        hours: row.hours,
      })),
      ...OPERATION_ROWS.map((name) => ({
        label:
          name === "Casing Run In Hole" ? t("report.casingRun") :
          name === "Injection Rods Run In Hole" ? t("report.rodsRun") :
          t("report.waterCirculation"),
        hours: hoursByPhase(
          derivedEntries,
          findPhaseByName(completionPhases, name)?.id ?? null,
        ),
      })),
    ],
  };

  return {
    t,
    hole,
    sheetData,
    isLogLoading,
    isLogMissing,
    logError,
    inputReportError,
    tubingError,
  };
}
