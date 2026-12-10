// The per-hole sheets after General Info: tubing, caliper, completion
// log and input report, each resolved to the model the API accepts.

import type { ParsedMasterfile } from "../masterfileTypes.ts";

import type { Drillhole } from "#shared/types/common.types.ts";
import type { TubingInstructionModel } from "#features/tubing-instruction/types.ts";
import type { InputReportModel } from "#features/input-report/types.ts";
import type { LogCompletionModel } from "#features/log-completion/types.ts";
import type { CaliperLogModel } from "#features/caliper/types.ts";

import type { IssueLog } from "./issueLog.ts";
import { normaliseName, toKeyValue } from "./matching.ts";
import type { MasterfileReference } from "./types.ts";

/** The casing string, with each joint typed from the equipment list. */
export function resolveTubing(
  log: IssueLog,
  reference: MasterfileReference,
  parsed: ParsedMasterfile,
  source: ParsedMasterfile["generalInfo"],
  hole: Drillhole | null,
  drillHoleId: string,
): TubingInstructionModel | null {
  const screenEquipment = reference.casingEquipments.find(
    (item) => (item.category ?? "").toLowerCase() === "screen",
  );

  const casingEquipment = reference.casingEquipments.find(
    (item) => (item.category ?? "").toLowerCase() === "casing",
  );

  const bottomCapEquipment = reference.casingEquipments.find(
    (item) => (item.category ?? "").toLowerCase() === "bottomcap",
  );

  if (parsed.tubing && parsed.tubing.intervals.length > 0) {
    if (!screenEquipment || !casingEquipment) {
      log.add({
        key: "tubing.tubeType",
        severity: "warning",
        sheet: "Tubing_Instru",
        field: "Tube type",
        message:
          "The casing equipment reference list has no screen or casing entry, so the joints will import without a type.",
      });
    }
  }

  const tubing: TubingInstructionModel | null =
    parsed.tubing && hole
      ? {
          id: "",
          drillHoleId,
          description: "",
          diameterDn: parsed.tubing.diameterDn,
          diameterOd: parsed.tubing.diameterOd,
          temperatureControl: null,
          screenMaterial: source?.screenMaterial ?? null,
          centralizerCount: source?.centralizerCount ?? null,
          groundLevelDepth: 0,
          tubingTopDepth: 0,
          tubingBottomDepth: null,
          screenTopDepth: null,
          screenBottomDepth: null,
          gravelTopDepth: null,
          gravelBottomDepth: null,
          totalDepth: source?.finalDepthInstruction ?? null,
          waterLevelDepth: null,
          createdDate: new Date().toISOString(),
          intervals: parsed.tubing.intervals.map((interval) => ({
            id: "",
            drillHoleId,
            sequence: interval.sequence,
            length: interval.length,
            diameter: interval.diameter ?? parsed.tubing?.diameterDn ?? null,
            totalLength: interval.totalLength,
            tubeTypeId: interval.isScreen
              ? (screenEquipment?.id ?? null)
              : interval.sequence === 1
                ? (bottomCapEquipment?.id ?? casingEquipment?.id ?? null)
                : (casingEquipment?.id ?? null),
            hasCentralizer: false,
          })),
        }
      : null;

  return tubing;
}

/** The caliper log, from ground level down. */
export function resolveCaliper(
  log: IssueLog,
  parsed: ParsedMasterfile,
  source: ParsedMasterfile["generalInfo"],
  hole: Drillhole | null,
  holeId: string | null,
  drillHoleId: string,
): CaliperLogModel | null {
  /*
   * The masterfile's caliper starts above ground - this file's first
   * row is at -0.1 m - because the sheet wants a step before the
   * collar to compute the first volume against. The database holds
   * depths from ground level down and rejects anything negative, so
   * those rows are dropped rather than clamped: clamping -0.1 to 0
   * would collide with the real 0 m reading, which is unique per log.
   *
   * The deepest dropped row is worth a tenth of a metre of borehole,
   * so the hole volume is unchanged for any practical purpose - but it
   * is said out loud rather than done quietly.
   */
  const aboveGround =
    parsed.caliper?.readings.filter((reading) => reading.depth < 0) ?? [];

  const caliperReadings =
    parsed.caliper?.readings.filter((reading) => reading.depth >= 0) ?? [];

  if (aboveGround.length > 0) {
    log.add({
      key: "caliper.aboveGround",
      severity: "note",
      sheet: "Caliper",
      field: "Readings above ground",
      value: `${aboveGround.length}`,
      message: `${
        aboveGround.length === 1
          ? "1 reading above ground level was"
          : `${aboveGround.length} readings above ground level were`
      } left out (down to ${Math.min(
        ...aboveGround.map((reading) => reading.depth),
      )} m). Depths are stored from ground level down.`,
    });
  }

  const caliper: CaliperLogModel | null =
    parsed.caliper && caliperReadings.length > 0 && hole
      ? {
          id: "",
          drillHoleId,
          fileName: null,
          wellName: holeId,
          company: source?.subcontractor ?? null,
          field: null,
          lasDate: null,
          caliperCurve: "CAL",
          nullValue: null,
          /*
           * The bit shows up as the shallowest reading, which is
           * drilled to gauge before anything washes out. Taken after
           * the above-ground rows have gone, so it is a depth the
           * database will also hold.
           */
          bitDiameterMm:
            caliperReadings.find((reading) => reading.caliper !== null)
              ?.caliper ?? null,
          finalDepthM:
            caliperReadings[caliperReadings.length - 1]?.depth ?? null,
          casingVolumeL: parsed.caliper.casingVolumeL,
          importedDate: new Date().toISOString(),
          readings: caliperReadings.map((reading, index) => ({
            id: "",
            caliperLogId: "",
            depth: reading.depth,
            caliper: reading.caliper,
            importedCaliper: reading.caliper,
            isFilled: false,
            isEdited: false,
            // The shallowest row is the seed: it carries no step of its
            // own and exists to give the next reading a previous depth.
            isSeed: index === 0,
          })),
        }
      : null;

  return caliper;
}

/** The completion log, with each row's phase looked up by name. */
export function resolveLogCompletion(
  log: IssueLog,
  reference: MasterfileReference,
  parsed: ParsedMasterfile,
  hole: Drillhole | null,
  drillHoleId: string,
): LogCompletionModel | null {
  const logCompletion: LogCompletionModel | null =
    parsed.logCompletion && hole
      ? {
          id: "",
          drillHoleId,
          startDateTime: parsed.logCompletion.startDateTime,
          endDateTime: null,
          rods: parsed.logCompletion.rods.map((rod) => ({
            id: "",
            logCompletionId: "",
            sequence: rod.sequence,
            length: rod.length,
            totalLength: rod.totalLength,
          })),
          entries: parsed.logCompletion.entries.map((entry) => ({
            id: "",
            logCompletionId: "",
            sequence: entry.sequence,
            fromDateTime: entry.fromDateTime,
            depthBottom: entry.depthBottom,
            depthTop: entry.depthTop,
            /*
             * Keyed by the phase name, not the row: a phase the
             * reference list does not have appears once in the review
             * however many rows use it, and correcting it fixes them
             * all at once.
             */
            phaseId:
              log.lookup(toKeyValue(reference.completionPhases), entry.phase, {
                sheet: "Log_Completion",
                field: `Phase "${entry.phase}"`,
                key: `logPhase.${normaliseName(entry.phase ?? "")}`,
              }) ?? null,
            bags: entry.bags,
            weightKg: entry.weightKg,
            comment: entry.comment,
          })),
        }
      : null;

  return logCompletion;
}

/** The input report, copied across as read. */
export function resolveInputReport(
  parsed: ParsedMasterfile,
  hole: Drillhole | null,
  drillHoleId: string,
): InputReportModel | null {
  const inputReport: InputReportModel | null =
    parsed.inputReport && hole
      ? {
          id: "",
          drillHoleId,
          cementPlugTopM: parsed.inputReport.cementPlugTopM,
          clayPlugTopM: parsed.inputReport.clayPlugTopM,
          gravelTopM: parsed.inputReport.gravelTopM,
          topScreenRealisedM: parsed.inputReport.topScreenRealisedM,
          bottomScreenRealisedM: parsed.inputReport.bottomScreenRealisedM,
          drillingStartDateTime: parsed.inputReport.drillingStartDateTime,
          drillingEndDateTime: parsed.inputReport.drillingEndDateTime,
          finalDepthM: parsed.inputReport.finalDepthM,
          cementPlugDensity: parsed.inputReport.cementPlugDensity,
          gelCementDensity: parsed.inputReport.gelCementDensity,
          headCementDensity: parsed.inputReport.headCementDensity,
          circulationVolumeM3: parsed.inputReport.circulationVolumeM3,
          waterQualityAfterCirculation:
            parsed.inputReport.waterQualityAfterCirculation,
          refusalOrPenaltyCriteria: false,
          penaltyLateDailyReport: false,
          refusalPoorSetting: false,
          supplyOfCementTon: null,
          acceptanceDate: null,
          deviationScreenM: parsed.inputReport.deviationScreenM,
          loggingPhase4Date: parsed.inputReport.loggingPhase4Date,
          loggingPhase4Spr: parsed.inputReport.loggingPhase4Spr,
          loggingPhase4Dll3: parsed.inputReport.loggingPhase4Dll3,
          developments: parsed.inputReport.developments.map((run) => ({
            id: "",
            inputReportId: "",
            ...run,
            // This Masterfile format has no verified temperature column.
            // Preserve the new InputReportDevelopment contract without
            // inventing an observation.
            temperatureC: null,
          })),
          additionalWork: [],
        }
      : null;

  return inputReport;
}
