import { test } from "node:test";
import assert from "node:assert/strict";

import {
  A4_PORTRAIT_PRINTABLE_PX,
  BLANK_LOG_ENTRY_ROWS,
  BLANK_LOG_ROD_ROWS,
  fitsOnePage,
  maxRowsOnOnePage,
} from "./blankForm.ts";

test("rod and completion log tables have matching heights", () => {
  assert.equal(BLANK_LOG_ROD_ROWS, BLANK_LOG_ENTRY_ROWS);
});

test("both page-one tables fit above the signature footer on A4 portrait", () => {
  assert.ok(fitsOnePage(BLANK_LOG_ROD_ROWS, A4_PORTRAIT_PRINTABLE_PX));
  assert.ok(fitsOnePage(BLANK_LOG_ENTRY_ROWS, A4_PORTRAIT_PRINTABLE_PX));
});

test("printed rows use most of the available height", () => {
  assert.ok(BLANK_LOG_ROD_ROWS >= maxRowsOnOnePage(A4_PORTRAIT_PRINTABLE_PX) - 2);
});

test("one extra row beyond the reserved page budget does not fit", () => {
  const maximum = maxRowsOnOnePage(A4_PORTRAIT_PRINTABLE_PX);
  assert.equal(fitsOnePage(maximum, A4_PORTRAIT_PRINTABLE_PX), true);
  assert.equal(fitsOnePage(maximum + 1, A4_PORTRAIT_PRINTABLE_PX), false);
});

test("invalid and undersized page dimensions are rejected", () => {
  assert.equal(fitsOnePage(-1, A4_PORTRAIT_PRINTABLE_PX), false);
  assert.equal(maxRowsOnOnePage(100), 0);
});
