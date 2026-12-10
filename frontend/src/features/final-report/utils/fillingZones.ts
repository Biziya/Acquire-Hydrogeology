// The five filling zones of the Final Report and the depths each one spans.
//
// Kept free of imports beyond types so it can be unit tested directly.

import type { ZoneBoundaries } from "./zoneBoundaries.ts";

/**
 * The five filling zones, listed top of hole downwards, matching the sheet's
 * numbering from -5- at the surface to -1- at the screen.
 *
 * `densityKgPerM3` is a genuine material constant, taken from the workbook's
 * reference tab, so it is safe to inline.
 *
 * The caliper volume each zone should have taken is deliberately NOT inlined.
 * It is computed per well from that well's caliper log, and the values in the
 * sample workbook belong to that well alone - hardcoding them would make every
 * other hole's bulk density quietly wrong. Caliper data is not persisted yet,
 * so bulk density reads "-" until it is. See the note under the table.
 */
/*
 * The fills are Final_Report's own, resolved from the workbook's theme
 * and tint rather than picked by eye. The marker cell takes the colour
 * at full strength and the row band the light version, which is what
 * ties a row to its band in the cross-section beside it.
 *
 *   Cement d1.8  lt2      #D0CECE / #F2F2F2
 *   Gel cement   accent1  #5B9BD5 / #DEEBF7
 *   Clay         accent6  #70AD47 / #E6F2DE
 *   Gravel       accent2  #ED7D31 / #FAEBDE
 */
export const FILLING_ZONES = [
  {
    key: "headCement",
    marker: "- 5 -",
    labelMn: "Цемент",
    labelEn: "Cement d1.8",
    phaseName: "Head Cement",
    densityKgPerM3: 1176,
    markerFill: "#D0CECE",
    rowFill: "#F2F2F2",
  },
  {
    key: "gelCement",
    marker: "- 4 -",
    labelMn: "Шингэн цемент",
    labelEn: "Gel cement d1.5",
    phaseName: "Gel Cement",
    densityKgPerM3: 450,
    markerFill: "#5B9BD5",
    rowFill: "#DEEBF7",
  },
  {
    key: "cementPlug",
    marker: "- 3 -",
    labelMn: "Цемент",
    labelEn: "Cement d1.8",
    phaseName: "Cement",
    densityKgPerM3: 1176,
    markerFill: "#D0CECE",
    rowFill: "#F2F2F2",
  },
  {
    key: "clay",
    marker: "- 2 -",
    labelMn: "Шавар",
    labelEn: "Clay",
    phaseName: "Clay Plug",
    densityKgPerM3: 1250,
    markerFill: "#70AD47",
    rowFill: "#E6F2DE",
  },
  {
    key: "gravel",
    marker: "- 1 -",
    labelMn: "Хайрга",
    labelEn: "Gravel",
    phaseName: "Gravel",
    densityKgPerM3: 1388.888888888889,
    markerFill: "#ED7D31",
    rowFill: "#FAEBDE",
  },
] as const;

/**
 * Zone boundaries, surface downwards. Each zone ends where the next begins,
 * so a missing depth breaks only the two thicknesses that touch it.
 * The top of the hole is the head cement, which the sheet fixes at 5 m.
 */
export const HEAD_CEMENT_BASE_M = 5;

/** The depth each zone runs from and to, in the order they are listed. */
export function zoneRange(
  key: string,
  boundaries: ZoneBoundaries,
): {
  top: number | null;
  bottom: number | null;
} {
  switch (key) {
    case "headCement":
      return { top: 0, bottom: HEAD_CEMENT_BASE_M };
    case "gelCement":
      return {
        top: HEAD_CEMENT_BASE_M,
        bottom: boundaries.cementPlugTop,
      };
    case "cementPlug":
      return { top: boundaries.cementPlugTop, bottom: boundaries.clayTop };
    case "clay":
      return { top: boundaries.clayTop, bottom: boundaries.gravelTop };
    case "gravel":
      return { top: boundaries.gravelTop, bottom: boundaries.screenBottom };
    default:
      return { top: null, bottom: null };
  }
}
