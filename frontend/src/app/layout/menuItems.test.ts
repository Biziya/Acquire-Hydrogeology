import { test } from "node:test";
import assert from "node:assert/strict";
import { matchesPath, menuItems } from "./menuItems.ts";
import { en } from "#shared/i18n/messages/en.ts";

const byKey = (key: string) => menuItems.find((item) => item.labelKey === key);

test("sidebar follows the proposed section order", () => {
  assert.deepEqual(menuItems.map((item) => item.labelKey), [
    "nav.overview", "nav.wellPassport", "nav.instructions",
    "nav.fieldData", "nav.wellTests", "nav.invoice", "nav.referenceTables",
  ]);
});

test("Overview reuses Summary and the reports are grouped in Well Passport", () => {
  assert.equal(byKey("nav.overview")?.to, "/summary");
  assert.deepEqual(byKey("nav.wellPassport")?.children?.map((c) => c.to),
    ["/well-passport", "/completion-report", "/final-report"]);
});

test("General Info remains available without an applied hole", () => {
  assert.deepEqual(byKey("nav.instructions")?.children?.map((c) => c.to ?? c.slug), [
    "/general-info", "drilling-instruction", "reaming-instruction",
    "tubing-instruction", "completion-instruction",
  ]);
});

test("Field Data preserves existing routes and enables WellCAD import", () => {
  const children = byKey("nav.fieldData")?.children ?? [];
  assert.deepEqual(children.map((c) => c.labelKey), [
    "nav.caliper", "nav.logCompletion", "nav.wellcadImport",
    "nav.additionalData", "nav.inputReport", "nav.import",
  ]);
  assert.equal(children.find((c) => c.labelKey === "nav.wellcadImport")?.to, "/wellcad-import");
  assert.equal(children.find((c) => c.labelKey === "nav.additionalData")?.disabled, true);
  assert.equal(byKey("nav.invoice")?.disabled, true);
});

test("Well Tests holds Air lift and four placeholder tests", () => {
  const children = byKey("nav.wellTests")?.children ?? [];
  assert.deepEqual(children.map((c) => c.labelKey), [
    "nav.airlift", "nav.stepDrawdownTest", "nav.longTermPumpingTest",
    "nav.injectionTest", "nav.tracerTest",
  ]);
  const [airlift, ...planned] = children;
  assert.equal(airlift.to, "/well-tests/air-lift");
  assert.ok(!airlift.disabled);
  for (const child of planned) {
    assert.equal(child.disabled, true);
    assert.equal(child.badge, "nav.soon");
    assert.ok(child.to?.startsWith("/well-tests/"));
  }
});

test("a placeholder's planned route never marks it, or its parent, active", () => {
  const wellTests = byKey("nav.wellTests")!;
  const planned = wellTests.children!.find((c) => c.disabled)!;
  assert.equal(matchesPath(planned, planned.to!), false);
  assert.equal(matchesPath(wellTests, planned.to!), false);
  assert.equal(matchesPath(wellTests, "/well-tests/air-lift"), true);
});

test("all active sidebar items lead somewhere; placeholders are never links", () => {
  for (const item of menuItems) {
    assert.ok(item.disabled || item.to || item.children?.length);
    if (item.disabled) assert.equal(item.to, undefined);
    for (const child of item.children ?? []) {
      // A placeholder may carry its planned `to`, never a slug.
      if (child.disabled) assert.equal(child.slug, undefined, `Placeholder ${child.labelKey} has a slug`);
      else assert.equal(Number(!!child.slug) + Number(!!child.to), 1,
        `Exactly one route type expected for ${child.labelKey}`);
    }
  }
});

test("all sidebar labels are translated", () => {
  for (const item of menuItems) {
    assert.ok(item.labelKey in en);
    for (const child of item.children ?? []) {
      assert.ok(child.labelKey in en);
      if (child.badge) assert.ok(child.badge in en);
    }
  }
});

test("no route occurs twice", () => {
  const routes = menuItems.flatMap((item) => [
    ...(item.to ? [item.to] : []),
    ...(item.children ?? []).flatMap((child) => child.to ? [child.to] : child.slug ? [`/${child.slug}`] : []),
  ]);
  assert.equal(new Set(routes).size, routes.length);
});
