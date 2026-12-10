import type { Id, SectionColor, Unit } from "./common.types";

export type ReportFieldType = "text" | "number" | "date" | "select";

export type ReportRow = {
  id: Id;
  label: string;
  value: string;
  unit?: Unit;
  fieldType?: ReportFieldType;
  editable?: boolean;
};

export type ReportSection = {
  id: Id;
  title: string;
  color: SectionColor;
  rows: ReportRow[];
};
