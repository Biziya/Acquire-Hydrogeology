import { test } from "node:test";
import assert from "node:assert/strict";

import { tubingHeadCapGeometry } from "./tubingHeadCapGeometry.ts";

test("head cap overhangs the connected pipe by 28% and stays centred", () => {
  const geometry = tubingHeadCapGeometry({
    centerX: 100,
    connectedPipeWidth: 24,
    segmentY: 20,
    segmentHeight: 4,
  });
  assert.ok(Math.abs(geometry.brimWidth - 30.72) < 1e-9);
  assert.ok(geometry.collarWidth > 24);
  assert.ok(geometry.brimWidth > geometry.collarWidth);
  assert.equal(geometry.brimX + geometry.brimWidth / 2, 100);
  assert.equal(geometry.collarX + geometry.collarWidth / 2, 100);
});

test("short head cap is a low-profile fitting connected to pipe below", () => {
  const geometry = tubingHeadCapGeometry({
    centerX: 100,
    connectedPipeWidth: 24,
    segmentY: 20,
    segmentHeight: 4,
  });
  assert.equal(geometry.brimHeight + geometry.collarHeight, 5);
  assert.equal(geometry.collarY + geometry.collarHeight, 24);
  assert.equal(geometry.brimY + geometry.brimHeight, geometry.collarY);
});

test("long cap interval does not become a long section of pipe", () => {
  const geometry = tubingHeadCapGeometry({
    centerX: 100,
    connectedPipeWidth: 24,
    segmentY: 20,
    segmentHeight: 30,
  });
  assert.equal(geometry.brimHeight + geometry.collarHeight, 7);
  assert.equal(geometry.collarY + geometry.collarHeight, 50);
});
