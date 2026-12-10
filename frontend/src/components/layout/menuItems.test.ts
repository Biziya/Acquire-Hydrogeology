import { test } from "node:test";
import assert from "node:assert/strict";
import { menuItems } from "./menuItems.ts";
import { en } from "../../i18n/messages/en.ts";

const byKey = (key: string) => menuItems.find((item) => item.labelKey === key);

test("sidebar follows the proposed section order", () => {
  assert.deepEqual(menuItems.map((item) => item.labelKey), [
    "nav.overview", "nav.wellPassport", "nav.instructions",
    "nav.fieldData", "nav.invoice", "nav.referenceTables",
  ]);
});

test("Overview reuses Summary and the reports are grouped in Well Passport", () => {
  assert.equal(byKey("nav.overview")?.path, "/summary");
  assert.deepEqual(byKey("nav.wellPassport")?.children?.map((c) => c.path),
    ["/well-passport", "/completion-report", "/final-report"]);
});

test("General Info remains available without an applied hole", () => {
  assert.deepEqual(byKey("nav.instructions")?.children?.map((c) => c.path ?? c.slug), [
    "/general-info", "drilling-instruction", "reaming-instruction",
    "tubing-instruction", "completion-instruction",
  ]);
});

test("Field Data preserves existing routes and enables WellCAD import", () => {
  const children = byKey("nav.fieldData")?.children ?? [];
  assert.deepEqual(children.map((c) => c.labelKey), [
    "nav.caliper", "nav.logCompletion", "nav.airlift", "nav.wellcadImport",
    "nav.additionalData", "nav.inputReport", "nav.import",
  ]);
  assert.equal(children.find((c) => c.labelKey === "nav.wellcadImport")?.path, "/wellcad-import");
  assert.equal(children.find((c) => c.labelKey === "nav.additionalData")?.disabled, true);
  assert.equal(byKey("nav.invoice")?.disabled, true);
});

test("all active sidebar items lead somewhere; placeholders never have routes", () => {
  for (const item of menuItems) {
    assert.ok(item.disabled || item.path || item.children?.length);
    if (item.disabled) assert.equal(item.path, undefined);
    for (const child of item.children ?? []) {
      assert.equal(Number(!!child.slug) + Number(!!child.path) + Number(!!child.disabled), 1,
        `Exactly one route type expected for ${child.labelKey}`);
    }
  }
});

test("all sidebar labels are translated", () => {
  for (const item of menuItems) {
    assert.ok(item.labelKey in en);
    for (const child of item.children ?? []) assert.ok(child.labelKey in en);
  }
});

test("no route occurs twice", () => {
  const routes = menuItems.flatMap((item) => [
    ...(item.path ? [item.path] : []),
    ...(item.children ?? []).flatMap((child) => child.path ? [child.path] : child.slug ? [`/${child.slug}`] : []),
  ]);
  assert.equal(new Set(routes).size, routes.length);
});
