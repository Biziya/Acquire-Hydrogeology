import type { FillingMaterialSpecMap } from "../../utils/fillingMaterialSpecs";
import type { FillingMaterial, FillingMaterialType } from "../../types/completionInstruction.types";

import { CompletionMaterialMeasurementTable } from "./CompletionMaterialMeasurementTable";
import {
  buildMaterialMeasurement,
  normalizeMaterials,
} from "./completionMaterial.utils";
import {
  caliperZoneVolume,
  litresPerMetre,
} from "#features/well-diagram/utils/casingVolume.ts";

interface Props {
  materials: FillingMaterial[];
  supplierNames?: Partial<Record<FillingMaterialType, string>>;
  materialSpecs: FillingMaterialSpecMap;
  holeDiameterMm: number;
  casingDiameterMm: number | null;
  /** Actual bottom of installed casing, from Tubing Instruction. */
  casingBottomDepthM: number | null;
  /** Where the borehole bottom sits, in the shared depth scale. */
  boreholeBottomY: number;

  /**
   * The hole's caliper log, in depth order with the cumulative volume.
   * Empty for a hole with no import, which leaves the Caliper column
   * blank rather than zero.
   */
  caliperReadings?: readonly {
    depth: number;
    cumulativeVolume: number | null;
  }[];
}

const TABLE_HEIGHT = 103;
const TABLE_GAP = 16;


export function CompletionMaterial({
  materials,
  supplierNames = {},
  materialSpecs,
  holeDiameterMm,
  casingDiameterMm,
  casingBottomDepthM,
  boreholeBottomY,
  caliperReadings = [],
}: Props) {
  // Measurements are derived, not stored: FillingMaterial carries only
  // depths and names, so each table is computed from the annulus geometry.
  const rows = normalizeMaterials(materials)
    .map((material) => ({
      material,
      measurement: casingDiameterMm === null ? null : buildMaterialMeasurement(
        material,
        holeDiameterMm,
        casingDiameterMm,
        /*
         * What the caliper actually measured over this material's own
         * interval, less the casing in the way. Null without a caliper
         * log, which keeps the column blank rather than zero.
         */
        caliperZoneVolume({
          readings: caliperReadings,
          zoneTopM: material.topDepth,
          zoneBottomM: material.bottomDepth,
          /*
           * This sheet is drawn for one casing diameter - the string's
           * own OD, from the tubing instruction - so the casing in a
           * zone is simply its height times that rate. The Summary and
           * the Final Report split the string at the crossover instead.
           */
          casingVolumeLitres:
            Math.max(
              Math.min(material.bottomDepth, casingBottomDepthM ?? material.bottomDepth) - material.topDepth,
              0,
            ) * litresPerMetre(casingDiameterMm ?? 0),
        }),
        materialSpecs,
        casingBottomDepthM,
      ),
    }))
    .filter(
      (
        row,
      ): row is typeof row & {
        measurement: NonNullable<typeof row.measurement>;
      } => row.measurement !== null,
    )
    // Deeper material sits lower on the page.
    /*
     * Shallowest first, which is both what the masterfile shows and
     * what the cascade below depends on.
     *
     * Completion_Instru lays the zones out with "- 5 -" head cement at
     * the top of the sheet and "- 1 -" gravel at the bottom, matching
     * the borehole. Sorting by bottomDepth descending did the reverse:
     * the deepest material was placed first at its own deep anchor and
     * every shallower one was pushed BELOW it, so head cement - which
     * belongs at the surface - ended up at the foot of the page, and
     * the last table ran off the sheet entirely.
     */
    .sort((a, b) => a.material.topDepth - b.material.topDepth);

  /*
   * Stacked upward from the borehole bottom.
   *
   * The deepest material is last in the list, so its table is anchored
   * so that its foot sits level with the bottom of the hole, and the
   * rest stack above it. That ties the one table whose position carries
   * meaning - the gravel pack, which reaches the bottom - to the thing
   * it describes.
   *
   * Anchoring every table to its own zone does not work: clay is often
   * under 6 m, far shorter than an 86px table, so the stack inherited
   * the gaps between zones and ran off the page. The shared colour
   * carries the connection for the rest.
   */
  const lastTop = boreholeBottomY - TABLE_HEIGHT;

  /*
   * Close the gaps rather than letting the top table run off the head of
   * the column, which is what the old depth anchoring did at the foot.
   */
  const gap =
    rows.length > 1
      ? Math.min(TABLE_GAP, Math.max(lastTop / (rows.length - 1) - TABLE_HEIGHT, 4))
      : TABLE_GAP;

  const positioned = rows.map((row, index) => ({
    ...row,
    // index counts from the top, so the last row lands on lastTop.
    top: Math.max(lastTop - (rows.length - 1 - index) * (TABLE_HEIGHT + gap), 0),
  }));

  return (
    <div className="relative h-full w-full">
      {positioned.map(({ material, measurement, top }) => (
        <div
          key={material.id}
          className="absolute left-0 w-[340px]"
          style={{ top: `${top}px` }}
        >
          <CompletionMaterialMeasurementTable
            material={material}
            measurement={measurement}
            supplier={supplierNames[material.materialType]}
          />
        </div>
      ))}
    </div>
  );
}
