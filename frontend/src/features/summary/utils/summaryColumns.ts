// src/utils/summaryColumns.ts
//
// The Summary sheet's columns, defined once, in the workbook's own
// order and under the workbook's own two header rows.
//
// The mapping to the "following" tab, column for column:
//
//   Well ID         A, C-F     (B is unlabelled in the workbook)
//   Drilling        G-S
//   Casing/Screen   T-AC
//   Gravel          AD-AI
//   Clay plug       AJ-AP
//   Cement plug     AQ-AW
//   Circulation     AX-BA
//   Gel Cement      BB-BG
//   Head cementing  BH-BK
//   Development     BL-BT
//   Logging Phase 4 BU-BW
//
// The Tests group, BY to CS, is absent: nothing in this application
// records a step drawdown, a pumping test, a flowmeter run, an
// injection test, a short pumping or a sampling date. Add it here once
// those sheets exist.
//
// The table and the CSV export both read this list, so a column cannot
// appear on screen and go missing from the download.

import {
  EMPTY,
  formatDate,
  formatDateTime,
  formatNumber,
  formatText,
} from "#shared/utils/format.ts";

import type { SummaryFilling, SummaryRow } from "./summaryRowTypes.ts";

export type SummaryColumn = {
  key: string;
  label: string;
  /** Numbers are right aligned so they compare down the column. */
  align: "left" | "right";
  /** The cell's text, already formatted. Blank values read as EMPTY. */
  value: (row: SummaryRow) => string;
};

export type SummaryGroup = {
  label: string;
  columns: SummaryColumn[];
};

const text = (
  key: string,
  label: string,
  read: (row: SummaryRow) => unknown,
): SummaryColumn => ({
  key,
  label,
  align: "left",
  value: (row) => formatText(read(row)),
});

const number = (
  key: string,
  label: string,
  read: (row: SummaryRow) => number | null,
  decimals = 2,
): SummaryColumn => ({
  key,
  label,
  align: "right",
  value: (row) => formatNumber(read(row), { decimals }),
});

/** A fraction shown as a percentage, as the workbook's "%" columns are. */
const percent = (
  key: string,
  label: string,
  read: (row: SummaryRow) => number | null,
  decimals = 2,
): SummaryColumn => ({
  key,
  label,
  align: "right",
  value: (row) => {
    const value = read(row);

    return value === null
      ? EMPTY
      : `${formatNumber(value * 100, { decimals })}%`;
  },
});

const date = (
  key: string,
  label: string,
  read: (row: SummaryRow) => string | null,
): SummaryColumn => ({
  key,
  label,
  align: "left",
  value: (row) => formatDate(read(row)),
});

/**
 * Builds one material's block.
 *
 * Each group shows a different subset, exactly as the workbook does:
 * only gravel and clay name a product, only the cements carry a
 * density, gravel has no curing column and head cement has neither a
 * time nor a curing column.
 */
function fillingColumns(
  prefix: string,
  read: (row: SummaryRow) => SummaryFilling,
  options: {
    typeLabel?: string;
    thicknessLabel?: string;
    curingLabel?: string;
    hasDensity?: boolean;
    hasTime?: boolean;
  },
): SummaryColumn[] {
  const {
    typeLabel,
    thicknessLabel,
    curingLabel,
    hasDensity = false,
    hasTime = true,
  } = options;

  const columns: SummaryColumn[] = [];

  if (typeLabel) {
    columns.push(text(`${prefix}Type`, typeLabel, (row) => read(row).type));
  }

  columns.push(
    number(
      `${prefix}Theoretical`,
      "Theoretical (kg)",
      (row) => read(row).theoreticalKg,
      0,
    ),
  );

  columns.push(
    number(`${prefix}Caliper`, "Caliper (kg)", (row) => read(row).caliperKg, 0),
    number(`${prefix}Used`, "Used (kg)", (row) => read(row).usedKg, 0),
  );

  if (hasDensity) {
    columns.push(
      number(`${prefix}Density`, "Density", (row) => read(row).density),
    );
  }

  if (thicknessLabel) {
    columns.push(
      number(
        `${prefix}Thickness`,
        thicknessLabel,
        (row) => read(row).thicknessM,
      ),
    );
  }

  if (hasTime) {
    columns.push(
      number(`${prefix}Time`, "Time (h)", (row) => read(row).timeH),
    );
  }

  if (curingLabel) {
    columns.push(
      number(`${prefix}Curing`, curingLabel, (row) => read(row).curingH),
    );
  }

  return columns;
}

export const SUMMARY_GROUPS: SummaryGroup[] = [
  {
    // A, C-F
    label: "Well ID",
    columns: [
      number("sequence", "Drilling Sequence", (row) => row.sequence, 0),
      text("projectId", "Project ID", (row) => row.projectId),
      text("wellId", "Final Well ID", (row) => row.wellId),
      text("type", "Type", (row) => row.type),
      text("purpose", "Purpose", (row) => row.purpose),
    ],
  },
  {
    // G-S
    label: "Drilling",
    columns: [
      {
        key: "t0",
        label: "t0",
        align: "left",
        value: (row) => formatDateTime(row.startDateTime),
      },
      {
        key: "tend",
        label: "tend",
        align: "left",
        value: (row) => formatDateTime(row.endDateTime),
      },
      number("duration", "Duration (d)", (row) => row.durationDays, 4),
      text("driller", "Driller", (row) => row.driller),
      text("rig", "Rig", (row) => row.rig),
      number("projectDepth", "Project Depth", (row) => row.projectDepthM),
      number("finalDepth", "Final Depth", (row) => row.finalDepthM),
      {
        key: "core",
        label: "core",
        align: "left",
        // A hole that was never cored and a hole nobody recorded are
        // different answers, so the tri-state is kept.
        value: (row) =>
          row.hasCore === null ? EMPTY : row.hasCore ? "Yes" : "No",
      },
      percent("coreRecovery", "core recovery (%)", (row) => row.coreRecovery),
      percent(
        "finalDeviation",
        "Final Deviation (%)",
        (row) => row.finalDeviation,
      ),
      number(
        "theoreticalVolume",
        "Theoretical hole volume (l)",
        (row) => row.theoreticalHoleVolumeL,
        0,
      ),
      number(
        "caliperVolume",
        "Caliper hole volume (l)",
        (row) => row.caliperHoleVolumeL,
        0,
      ),
      percent("volumeExcess", "%", (row) => row.holeVolumeExcess, 1),
    ],
  },
  {
    // T-AC
    label: "Casing / Screen",
    columns: [
      number("casingDepth", "Casing Depth (m)", (row) => row.casingDepthM),
      {
        key: "casingDn",
        label: "Casing (Ø)",
        align: "left",
        value: (row) =>
          row.casingDn === null
            ? EMPTY
            : `DN${formatNumber(row.casingDn, { decimals: 0 })}`,
      },
      text("casingType", "Casing Type", (row) => row.casingType),
      number(
        "crossoverTop",
        "Depth Top Crossover (m)",
        (row) => row.crossoverTopM,
      ),
      text("screenType", "Screen Type", (row) => row.screenType),
      text("settler", "Setller (m)", (row) => row.settler),
      number(
        "annularVolume",
        "Annular Volume (m³)",
        (row) => row.annularVolumeM3,
      ),
      number("casingTime", "Casing (time/h)", (row) => row.casingTimeH),
      number(
        "rodsTime",
        "Injection rods (time/h)",
        (row) => row.injectionRodsTimeH,
      ),
      number(
        "logging2",
        "Logging phase 2 (time/h)",
        (row) => row.loggingPhase2H,
      ),
    ],
  },
  {
    // AD-AI
    label: "Gravel",
    columns: fillingColumns("gravel", (row) => row.gravel, {
      typeLabel: "Type (mm)",
      thicknessLabel: "Above Screens (m)",
    }),
  },
  {
    // AJ-AP
    label: "Clay plug",
    columns: fillingColumns("clay", (row) => row.clayPlug, {
      typeLabel: "Type",
      thicknessLabel: "Thickness",
      curingLabel: "Swelling (h)",
    }),
  },
  {
    // AQ-AW
    label: "Cement plug",
    columns: fillingColumns("cement", (row) => row.cementPlug, {
      thicknessLabel: "Thickness (m)",
      curingLabel: "Cement setting",
      hasDensity: true,
    }),
  },
  {
    // AX-BA
    label: "Circulation",
    columns: [
      number("circTime", "Time (h)", (row) => row.circulationTimeH),
      number("circVolume", "Volume (m³)", (row) => row.circulationVolumeM3),
      number(
        "circWellVolumes",
        "Volume (well volume)",
        (row) => row.circulationWellVolumes,
      ),
      text(
        "circWaterQuality",
        "Water quality",
        (row) => row.circulationWaterQuality,
      ),
    ],
  },
  {
    // BB-BG
    label: "Gel Cement",
    columns: fillingColumns("gelCement", (row) => row.gelCement, {
      thicknessLabel: "Thickness (m)",
      hasDensity: true,
    }),
  },
  {
    // BH-BK. The one block with no caliper and no time column.
    label: "Head cementing",
    columns: [
      number(
        "headCementTheoretical",
        "Theoretical",
        (row) => row.headCement.theoreticalKg,
        0,
      ),
      number("headCementUsed", "Used", (row) => row.headCement.usedKg, 0),
      number(
        "headCementDensity",
        "Density",
        (row) => row.headCement.density,
      ),
      number(
        "headCementThickness",
        "Thickness",
        (row) => row.headCement.thicknessM,
      ),
    ],
  },
  {
    // BL-BT
    label: "Development",
    columns: [
      date("developmentDate", "Date", (row) => row.developmentDate),
      number("pressure", "Pressure (bar)", (row) => row.pressureBar),
      number("airPipe", "Airpipe Depth (m)", (row) => row.airPipeDepthM),
      number("flowRate", "Flowrate (m³/h)", (row) => row.flowRateM3h),
      number("devDuration", "Duration (h)", (row) => row.developmentDurationH),
      text("waterQuality", "Water quality", (row) => row.waterQuality),
      number("ec", "EC (mS/cm)", (row) => row.ecMsCm),
      number("ph", "pH", (row) => row.ph),
      number("decanter", "Decanter (m)", (row) => row.decanterM),
    ],
  },
  {
    // BU-BW
    label: "Logging Phase 4",
    columns: [
      date("logging4Date", "Date", (row) => row.loggingPhase4Date),
      number("logging4Spr", "SPR", (row) => row.loggingPhase4Spr),
      number("logging4Dll3", "DLL3", (row) => row.loggingPhase4Dll3),
    ],
  },
];

/** Every column, in order, flattened out of the groups. */
export const SUMMARY_COLUMNS: SummaryColumn[] = SUMMARY_GROUPS.flatMap(
  (group) => group.columns,
);

/* ------------------------------------------------------------------ */
/* CSV                                                                 */
/* ------------------------------------------------------------------ */

/**
 * Quotes a field for CSV. Anything carrying a comma, a quote or a line
 * break is wrapped and its quotes doubled, which is what Excel reads.
 */
export function escapeCsvField(value: string): string {
  if (!/[",\n\r]/.test(value)) return value;

  return `"${value.replace(/"/g, '""')}"`;
}

/**
 * The sheet as CSV, with the workbook's two header rows.
 *
 * The first row repeats each group's name over its own first column and
 * leaves the rest blank, which is how the merged cells read when the
 * workbook itself is exported.
 *
 * A blank cell is written as an empty field rather than as the dash the
 * screen shows, so the file arrives in Excel as an empty cell and not
 * as text that breaks every formula pointed at it.
 */
export function toSummaryCsv(rows: SummaryRow[]): string {
  const groupRow = SUMMARY_GROUPS.flatMap((group) =>
    group.columns.map((_, index) => (index === 0 ? group.label : "")),
  );

  const headerRow = SUMMARY_COLUMNS.map((column) => column.label);

  const bodyRows = rows.map((row) =>
    SUMMARY_COLUMNS.map((column) => {
      const value = column.value(row);

      return value === EMPTY ? "" : value;
    }),
  );

  return [groupRow, headerRow, ...bodyRows]
    .map((cells) => cells.map(escapeCsvField).join(","))
    .join("\n");
}
