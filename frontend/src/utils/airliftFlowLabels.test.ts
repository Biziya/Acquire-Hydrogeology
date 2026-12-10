import assert from "node:assert/strict";
import test from "node:test";
import { AIRLIFT_FLOW_LABELS } from "./airliftFlowLabels.ts";

test("air and water flows are explicitly distinguished in all supported languages", () => {
  for (const locale of ["en", "mn", "fr"] as const) {
    assert.ok(AIRLIFT_FLOW_LABELS[locale].air);
    assert.ok(AIRLIFT_FLOW_LABELS[locale].water);
    assert.notEqual(AIRLIFT_FLOW_LABELS[locale].air, AIRLIFT_FLOW_LABELS[locale].water);
  }
});
