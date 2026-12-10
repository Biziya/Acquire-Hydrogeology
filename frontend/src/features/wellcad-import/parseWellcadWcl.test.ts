import assert from "node:assert/strict";
import test from "node:test";
import { parseWellcadWcl } from "./parseWellcadWcl.ts";

function fakeDocument(tokens: string[]): Uint8Array {
  const header = Uint8Array.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
  const chunks = tokens.map((t) => {
    const out = new Uint8Array(t.length * 2 + 4);
    for (let i = 0; i < t.length; i += 1) out[2 * i] = t.charCodeAt(i);
    return out;
  });
  const data = new Uint8Array(Math.max(512, 512 + chunks.reduce((sum, chunk) => sum + chunk.length, 0)));
  data.set(header);
  let offset = 512;
  for (const chunk of chunks) { data.set(chunk, offset); offset += chunk.length; }
  return data;
}

const example = [
  "WELL", "WELL", "TEST_HOLE_001", "DEPTH_DRILLER", "152.5", "DEPTH_LOGGER", "152.5",
  "WireWoundCasing", "Wire-wound screen casing", "Wire-wound screen casing", "138.77-144.42",
  "drill", "0.00-152.50", "Cement", "Cementation", "Cementation", "120.40-129.90",
  "Clay Plug", "Clay Plug", "Clay Plug", "129.90-132.60",
  "Gravel", "Gravel pack", "Gravel pack", "132.60-152.50", "Equipment",
];

test("extracts an explicit screen interval, total depth and annular filling candidates", () => {
  const result = parseWellcadWcl(fakeDocument(example));
  assert.equal(result.wellId, "TEST_HOLE_001");
  assert.deepEqual(Object.fromEntries(result.candidates.map((c) => [c.field, c.value])), {
    finalDepthM: 152.5,
    topScreenRealisedM: 138.77,
    bottomScreenRealisedM: 144.42,
    cementPlugTopM: 120.4,
    clayPlugTopM: 129.9,
    gravelTopM: 132.6,
  });
  assert.equal(result.candidates.filter((c) => c.sensitive).length, 3);
});

test("detects conflicting driller and logger depths rather than guessing", () => {
  const result = parseWellcadWcl(fakeDocument(example.map((s, i) =>
    i === 6 ? "153.0" : s,
  )));
  assert.equal(result.candidates.some((c) => c.field === "finalDepthM"), false);
  assert.match(result.warnings.join(" "), /disagree/);
});

test("ignores an embedded source log WELL ID when the printed header is explicit", () => {
  const result = parseWellcadWcl(fakeDocument([...example, "WELL", "OLD_SOURCE_WELL"]));
  assert.equal(result.wellId, "TEST_HOLE_001");
  assert.match(result.warnings.join(" "), /source-log WELL/);
});

test("rejects non OLE and missing metadata", () => {
  assert.throws(() => parseWellcadWcl(new Uint8Array(512)), /Not a supported/);
  assert.throws(() => parseWellcadWcl(fakeDocument(["WELL", "WELL", "TEST"])), /no recognisable/);
});

test("does not infer screen from unlabelled depth-like values", () => {
  const result = parseWellcadWcl(fakeDocument(example.filter(
    (s) => s !== "WireWoundCasing" && s !== "Wire-wound screen casing",
  )));
  assert.equal(result.candidates.some((c) => c.field === "topScreenRealisedM"), false);
});
