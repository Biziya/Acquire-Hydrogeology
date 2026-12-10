/**
 * Input report for a drill hole, ported from the Input_Report sheet.
 */

/** One development run. Duration is end - start, derived rather than stored. */
export interface InputReportDevelopment {
  id: string;
  inputReportId: string;
  sequence: number;

  /** ISO date string, e.g. "2026-07-12". */
  date: string | null;
  /** "HH:mm:ss" clock times. */
  startTime: string | null;
  endTime: string | null;

  developmentType: string;

  pressureBar: number | null;
  columnDepthM: number | null;
  flowRateM3h: number | null;

  waterQuality: string;

  /** Electrical conductivity, mS/cm. */
  ecMsCm: number | null;
  ph: number | null;
  /** Water temperature in degrees Celsius. */
  temperatureC: number | null;
  decenterM: number | null;
}

/** Work requested by the customer beyond the scope of the job. */
export interface InputReportAdditionalWork {
  id: string;
  inputReportId: string;
  sequence: number;

  task: string;

  date: string | null;
  startDateTime: string | null;
  endDateTime: string | null;
}

export interface InputReportModel {
  id: string;
  drillHoleId: string;

  // WellCAD: depths read off the logging run ------------------------------
  cementPlugTopM: number | null;
  clayPlugTopM: number | null;
  gravelTopM: number | null;
  topScreenRealisedM: number | null;
  bottomScreenRealisedM: number | null;

  // Drilling summary ------------------------------------------------------
  drillingStartDateTime: string | null;
  drillingEndDateTime: string | null;
  finalDepthM: number | null;

  cementPlugDensity: number | null;
  gelCementDensity: number | null;
  headCementDensity: number | null;

  circulationVolumeM3: number | null;
  waterQualityAfterCirculation: string;

  // Invoice ---------------------------------------------------------------
  refusalOrPenaltyCriteria: boolean;
  penaltyLateDailyReport: boolean;
  refusalPoorSetting: boolean;

  supplyOfCementTon: number | null;
  acceptanceDate: string | null;
  deviationScreenM: number | null;

  /*
   * Logging phase 4: the geophysical run made after completion. The
   * masterfile reports it as a date and two curve readings, and the
   * Summary has columns for all three.
   */
  loggingPhase4Date: string | null;
  loggingPhase4Spr: number | null;
  loggingPhase4Dll3: number | null;

  developments: InputReportDevelopment[];
  additionalWork: InputReportAdditionalWork[];
}

/** A development run with its derived duration in hours. */
export interface DerivedInputReportDevelopment extends InputReportDevelopment {
  durationHours: number | null;
}
