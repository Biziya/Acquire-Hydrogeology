import assert from "node:assert/strict";
import { test } from "node:test";
import { compactCentralizerGeometry, compactCentralizerSideGeometry } from "./tubingCentralizerPosition.ts";

test("upper/middle/lower centralizers remain within their tube", () => {
  const upper = compactCentralizerGeometry(100, 80, "upper");
  const middle = compactCentralizerGeometry(100, 80, "middle");
  const lower = compactCentralizerGeometry(100, 80, "lower");
  assert.ok(upper.y < middle.y && middle.y < lower.y);
  for (const value of [upper, middle, lower]) {
    assert.ok(value.y >= 100);
    assert.ok(value.y + value.height <= 180);
    assert.ok(value.height <= 16);
  }
});
test("compact centralizer on a short segment cannot overlap the next tube", () => {
  const value = compactCentralizerGeometry(10, 7, "lower");
  assert.ok(value.y >= 10 && value.y + value.height <= 17);
});

test("a 5.73m tube at a 170m/630px scale has three distinct side-clip heights", () => {
  const tubeHeight = (5.73 / 170) * 630;
  const upper = compactCentralizerGeometry(100, tubeHeight, "upper");
  const middle = compactCentralizerGeometry(100, tubeHeight, "middle");
  const lower = compactCentralizerGeometry(100, tubeHeight, "lower");
  assert.ok(upper.y < middle.y && middle.y < lower.y);
  assert.ok(upper.height >= 10, "the bow spring stays legible");
  for (const clip of [upper, middle, lower]) {
    assert.ok(clip.y >= 100);
    assert.ok(clip.y + clip.height <= 100 + tubeHeight + 1e-9);
  }
});

test("an extremely short tube clips the bow spring inside its own bounds", () => {
  const tiny = compactCentralizerGeometry(8, 3, "middle");
  assert.equal(tiny.y, 8);
  assert.equal(tiny.height, 3);
});

test("centralizer is mounted to the right of the physical pipe, not over it", () => {
  const clip = compactCentralizerSideGeometry(94, 24, 100, 21, "middle");
  assert.ok(clip.x > 94 + 24);
  assert.ok(clip.x + clip.width < 137, "fits inside the diagram's borehole width");
  assert.ok(clip.y >= 100);
  assert.ok(clip.y + clip.height <= 121);
});

test("upper, middle and lower change Y only, preserving the side attachment", () => {
  const clips = (["upper", "middle", "lower"] as const).map((position) =>
    compactCentralizerSideGeometry(94, 24, 100, 21, position),
  );
  assert.ok(clips[0].y < clips[1].y && clips[1].y < clips[2].y);
  assert.equal(clips[0].x, clips[1].x);
  assert.equal(clips[1].x, clips[2].x);
  assert.equal(clips[0].width, clips[2].width);
});
