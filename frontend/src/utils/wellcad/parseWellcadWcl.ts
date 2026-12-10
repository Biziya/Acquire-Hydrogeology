/**
 * Conservative WCL preview parser for the WellCAD OLE2 files used in this project.
 *
 * WellCAD's native document serialization is proprietary. We do NOT parse log
 * curves or claim to understand the entire container. For these files, text
 * labels and annotated intervals are stored as UTF-16LE in the uncompressed
 * OLE `Contents` data. We recover only values with an explicit nearby label.
 * Any unverified mapping remains a candidate, NEVER silently written.
 */

export const WELLCAD_FIELD_LABELS = {
  topScreenRealisedM: "Top screen realised – logging (m)",
  bottomScreenRealisedM: "Bottom screen realised – logging (m)",
  finalDepthM: "Final depth (m)",
  cementPlugTopM: "Cement plug top (m)",
  clayPlugTopM: "Clay plug top (m)",
  gravelTopM: "Gravel pack top (m)",
} as const;

export type WellcadFieldKey = keyof typeof WELLCAD_FIELD_LABELS;

export type WellcadCandidate = {
  field: WellcadFieldKey;
  value: number;
  source: string;
  /** Fill interval interpretations always require comparison with printed log. */
  sensitive: boolean;
};

export type WellcadPreview = {
  wellId: string | null;
  candidates: WellcadCandidate[];
  facts: { label: string; value: string }[];
  warnings: string[];
};

type Fragment = { offset: number; value: string };
type Interval = { top: number; bottom: number };

function fragmentsFromUtf16Ascii(bytes: Uint8Array): Fragment[] {
  const fragments: Fragment[] = [];
  let offset = 0;
  while (offset + 1 < bytes.length) {
    if (bytes[offset] < 32 || bytes[offset] > 126 || bytes[offset + 1] !== 0) {
      offset += 1;
      continue;
    }
    const start = offset;
    let text = "";
    while (
      offset + 1 < bytes.length &&
      bytes[offset] >= 32 && bytes[offset] <= 126 &&
      bytes[offset + 1] === 0
    ) {
      text += String.fromCharCode(bytes[offset]);
      offset += 2;
    }
    if (text.trim().length >= 3) {
      fragments.push({ offset: start, value: text.trim() });
    }
  }
  return fragments;
}

function parseNumber(text: string | undefined): number | null {
  if (!text || !/^\d{1,6}(?:\.\d{1,3})?$/.test(text)) return null;
  const number = Number(text);
  return Number.isFinite(number) && number <= 999999.999 ? number : null;
}

function parseInterval(text: string): Interval | null {
  const match = /^(-?\d{1,6}(?:\.\d{1,3})?)-(-?\d{1,6}(?:\.\d{1,3})?)$/.exec(text);
  if (!match) return null;
  const top = Number(match[1]);
  const bottom = Number(match[2]);
  return top < bottom && bottom <= 999999.999 ? { top, bottom } : null;
}

function pairedValue(items: Fragment[], key: string): string | null {
  const hits: string[] = [];
  for (let i = 0; i + 1 < items.length; i += 1) {
    if (items[i].value !== key) continue;
    const next = items[i + 1];
    // The named metadata item and its value are encoded adjacently.
    if (next.offset - (items[i].offset + 2 * items[i].value.length) > 28) continue;
    hits.push(next.value);
  }
  const distinct = [...new Set(hits)];
  return distinct.length === 1 ? distinct[0] : null;
}

function intervalAfter(items: Fragment[], label: string): Interval[] {
  const intervals: Interval[] = [];
  const structuralBoundary = new Set([
    "PlainCasing", "WireWoundCasing", "SlottedCasing", "PerforatedCasing",
    "Cement", "Clay Plug", "Gravel", "Gel cement", "Equipment",
  ]);
  for (let i = 0; i < items.length; i += 1) {
    if (items[i].value !== label) continue;
    for (let j = i + 1; j <= i + 5 && j < items.length; j += 1) {
      if (structuralBoundary.has(items[j].value)) break;
      const interval = parseInterval(items[j].value);
      if (interval) {
        intervals.push(interval);
        break;
      }
    }
  }
  return intervals;
}

function oneDistinctInterval(intervals: Interval[]): Interval | null {
  const unique = new Map(intervals.map((i) => [`${i.top}/${i.bottom}`, i]));
  return unique.size === 1 ? [...unique.values()][0] : null;
}

/** Never accepts PDF, JPG, LAS or WDT as though they were a WCL document. */
export function parseWellcadWcl(bytes: Uint8Array): WellcadPreview {
  if (bytes.length > 20 * 1024 * 1024) {
    throw new Error("WCL file exceeds the 20 MB preview limit.");
  }
  const magic = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1];
  if (bytes.length < 512 || magic.some((byte, i) => byte !== bytes[i])) {
    throw new Error("Not a supported WellCAD WCL/OLE2 file.");
  }

  const items = fragmentsFromUtf16Ascii(bytes);
  const warnings: string[] = [];
  // Reject template-only files: a real imported log must contain well metadata
  // plus non-template depth data. The extension is separately checked by UI.
  const hasMetadata = items.some((item) => item.value === "DEPTH_DRILLER") &&
    items.some((item) => item.value === "WELL");
  if (!hasMetadata) {
    throw new Error("This WCL has no recognisable WellCAD well/depth metadata. It was not imported.");
  }

  const wellIds = items.flatMap((item, i) =>
    item.value === "WELL" && i + 1 < items.length
      ? [items[i + 1].value]
      : [],
  ).filter((value) => value !== "WELL" && /^[A-Za-z0-9][A-Za-z0-9_-]{4,100}$/.test(value));
  // Layout header uses WELL / WELL / <ID>; embedded source LAS logs may
  // have a different WELL mnemonic. Never replace the printed well id with
  // a source log name such as ZOOV_1220_1.
  const layoutIds: string[] = [];
  for (let i = 0; i + 2 < items.length; i += 1) {
    if (items[i].value === "WELL" && items[i + 1].value === "WELL") {
      const id = items[i + 2].value;
      if (/^[A-Za-z0-9][A-Za-z0-9_-]{4,100}$/.test(id)) layoutIds.push(id);
    }
  }
  const uniqueLayoutIds = [...new Set(layoutIds)];
  const distinctIds = [...new Set(wellIds)];
  const wellId = uniqueLayoutIds.length === 1
    ? uniqueLayoutIds[0]
    : distinctIds.length === 1 ? distinctIds[0] : null;
  if (!wellId) warnings.push("Well ID is missing or ambiguous; no database update is permitted.");
  if (wellId && distinctIds.some((id) => id !== wellId)) {
    warnings.push("Embedded source-log WELL metadata differs from the report header WELL ID. The report header ID is used; confirm the target hole.");
  }

  const candidates: WellcadCandidate[] = [];
  const add = (field: WellcadFieldKey, value: number | null, source: string, sensitive = false) => {
    if (value !== null && value >= 0) candidates.push({ field, value, source, sensitive });
  };

  const depthDriller = parseNumber(pairedValue(items, "DEPTH_DRILLER") ?? undefined);
  const depthLogger = parseNumber(pairedValue(items, "DEPTH_LOGGER") ?? undefined);
  if (depthDriller !== null && depthLogger !== null && Math.abs(depthDriller - depthLogger) > 0.001) {
    warnings.push("DEPTH_DRILLER and DEPTH_LOGGER disagree; final depth was not suggested.");
  } else {
    add("finalDepthM", depthDriller ?? depthLogger, "WellCAD metadata: DEPTH_DRILLER / DEPTH_LOGGER");
  }

  // The equipment log in the sample uses WellCAD's WireWoundCasing class
  // for the realised screen. Other objects are previewed only when similarly
  // labelled, rather than inferred from arbitrary neighbouring numbers.
  const screenTypes = ["WireWoundCasing", "SlottedCasing", "PerforatedCasing"];
  const intervalsByType = screenTypes.flatMap((type) =>
    intervalAfter(items, type).map((interval) => ({ type, interval })),
  );
  const screen = oneDistinctInterval(intervalsByType.map((item) => item.interval));
  if (screen && screen.top >= 0) {
    add("topScreenRealisedM", screen.top, "WellCAD equipment: screen interval");
    add("bottomScreenRealisedM", screen.bottom, "WellCAD equipment: screen interval");
  } else {
    warnings.push("Exactly one unambiguous realised screen interval could not be recovered.");
  }

  // The annular fill log is separate from the equipment log. These are
  // intentionally manual-review fields, not automatically selected.
  const drillIndex = items.findIndex((item, i) => item.value === "drill" &&
    i + 1 < items.length && parseInterval(items[i + 1].value) !== null);
  const equipmentIndex = drillIndex < 0 ? -1 : items.findIndex((item, i) =>
    i > drillIndex && item.value === "Equipment");
  if (drillIndex >= 0 && equipmentIndex > drillIndex) {
    const log = items.slice(drillIndex, equipmentIndex);
    for (const [label, field] of [
      ["Cement", "cementPlugTopM"],
      ["Clay Plug", "clayPlugTopM"],
      ["Gravel", "gravelTopM"],
    ] as const) {
      const intervals = intervalAfter(log, label);
      const unique = oneDistinctInterval(intervals);
      if (unique && unique.top >= 0) {
        add(field, unique.top, `WellCAD annular fill: ${label} interval`, true);
      } else {
        warnings.push(`No unambiguous ${label} annular filling interval; field omitted.`);
      }
    }
  } else {
    warnings.push("Annular fill log could not be located; filling depths are not suggested.");
  }

  if (screen && depthDriller !== null && screen.bottom > depthDriller) {
    // Do not let an internally contradictory depth through to the preview.
    warnings.push("The reported screen extends below the final depth; screen values were discarded.");
    for (let i = candidates.length - 1; i >= 0; i -= 1) {
      if (candidates[i].field === "topScreenRealisedM" || candidates[i].field === "bottomScreenRealisedM") {
        candidates.splice(i, 1);
      }
    }
  }

  const facts: { label: string; value: string }[] = [];
  const addFact = (label: string, value: string | null) => {
    if (value) facts.push({ label, value });
  };
  addFact("Well ID", wellId);
  addFact("Well type", pairedValue(items, "Type of Well :"));
  addFact("Drilling start (not operation date)", pairedValue(items, "DRILL_START_DATE"));
  addFact("Drilling end (not operation date)", pairedValue(items, "DRILL_END_DATE"));
  addFact("Logging start", pairedValue(items, "LOG_DATE_START"));
  addFact("Drilling company", pairedValue(items, "DRILL_COMPAGNY"));
  addFact("Screen interval", screen ? `${screen.top}–${screen.bottom} m` : null);

  if (!candidates.length) warnings.push("No supported WellCAD depth values could be extracted confidently.");
  warnings.push("WellCAD's native WCL is not fully decoded; geophysical curves, material IDs and arbitrary template objects are not imported.");

  return { wellId, candidates, facts, warnings };
}
