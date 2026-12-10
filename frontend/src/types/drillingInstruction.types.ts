export interface DrillingInstructionModel {
  projectNo: string;
  wellNo?: string;
  x?: string;
  y?: string;
  z?: string;
  contractor?: string;
  workDescription?: string;

  rig?: string;
  diameterInch?: string;
  diameterMm?: string;

  topDepth?: string;
  finalDepth?: string;
  legendLabel?: string;

  date?: string;
  hydrogeologist?: string;
}
