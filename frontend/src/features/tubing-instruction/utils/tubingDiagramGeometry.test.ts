import { test } from "node:test";
import assert from "node:assert/strict";
import { tubingDiagramGeometry } from "./tubingDiagramGeometry.ts";
import { buildCasingSegments } from "#features/well-diagram/utils/casingString.ts";

const dimensions = { boreholeY: 20, boreholeHeight: 630 };

test("170 m tubing bottom touches the 170 m requested hole bottom", () => {
  const layout = tubingDiagramGeometry({
    tubingBottomDepth: 170,
    requestedDepth: 170,
    totalIntervalLength: 164.72,
    ...dimensions,
  });

  assert.equal(layout.stringBottomY, 650);
  assert.equal(layout.stringHeight, 630);
  assert.equal(layout.separateBottomMarker, false);
});

test("160 m tubing bottom leaves 10 m of space in a 170 m hole", () => {
  const layout = tubingDiagramGeometry({
    tubingBottomDepth: 160,
    requestedDepth: 170,
    totalIntervalLength: 164.72,
    ...dimensions,
  });

  assert.equal(layout.stringBottomY, 20 + (160 / 170) * 630);
  assert.ok(650 - layout.stringBottomY > 0);
  assert.equal(layout.stringHeight, (160 / 170) * 630);
  assert.equal(layout.separateBottomMarker, true);
});

test("changing the entered bottom moves the shoe, not the hole bottom", () => {
  const inputs = [150, 160, 170].map((tubingBottomDepth) =>
    tubingDiagramGeometry({
      tubingBottomDepth,
      requestedDepth: 170,
      totalIntervalLength: 164.72,
      ...dimensions,
    }).stringBottomY,
  );

  assert.ok(inputs[0] < inputs[1]);
  assert.ok(inputs[1] < inputs[2]);
  assert.equal(inputs[2], 650);
});

test("absent requested depth is not replaced with realised depth", () => {
  const layout = tubingDiagramGeometry({
    tubingBottomDepth: 170,
    requestedDepth: null,
    totalIntervalLength: 164.72,
    ...dimensions,
  });

  assert.equal(layout.holeDepth, null);
  assert.equal(layout.stringBottomY, 650);
  assert.equal(layout.separateBottomMarker, false);
});

test("missing tubing bottom remains missing, never an invented zero label", () => {
  const layout = tubingDiagramGeometry({
    tubingBottomDepth: null,
    requestedDepth: 170,
    totalIntervalLength: 160,
    ...dimensions,
  });

  assert.equal(layout.savedBottom, null);
  assert.equal(layout.stringBottomY, 20 + (160 / 170) * 630);
});

test("an invalid over-depth entry stays inside the fixed drawing", () => {
  const layout = tubingDiagramGeometry({
    tubingBottomDepth: 180,
    requestedDepth: 170,
    totalIntervalLength: 164.72,
    ...dimensions,
  });

  assert.equal(layout.stringBottomY, 650);
  assert.equal(layout.holeDepth, 170);
  assert.equal(layout.separateBottomMarker, false);
});

test("the actual bottom cap of the string touches the hole floor at 170/170", () => {
  const layout = tubingDiagramGeometry({
    tubingBottomDepth: 170,
    requestedDepth: 170,
    totalIntervalLength: 5.73,
    ...dimensions,
  });
  const segments = buildCasingSegments({
    intervals: [{
      id: "joint-1",
      drillHoleId: "BH-1",
      sequence: 1,
      length: 5.73,
      diameter: 100,
      totalLength: null,
      tubeTypeId: null,
      hasCentralizer: false,
    }],
    casingEquipments: [],
    tubingBottomDepth: layout.stringBottomDepth,
    boreholeBottomY: layout.stringBottomY,
    boreholeHeight: layout.stringHeight,
  });

  assert.equal(segments[0].y + segments[0].height, 650);
});
