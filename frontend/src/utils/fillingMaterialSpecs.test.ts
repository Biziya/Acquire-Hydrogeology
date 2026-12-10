import { test } from "node:test";
import assert from "node:assert/strict";
import { mapFillingMaterialSpecs } from "./fillingMaterialSpecs.ts";
import { buildMaterialMeasurement } from "../components/completion-instruction/completionMaterial.utils.ts";
import type { ReferenceRow } from "#features/reference-tables/types.ts";

const rows: ReferenceRow[] = [
  { Id: "BENTONITE", NameEn: "Wetronit", NameMn: "Бентонит", LitresPerBag: 20, KgPerBag: 25, LitresPerBucket: 20, KgPerCubicMetre: 1250, PlacementMassKgPerL: 1.25, SortOrder: 30 },
  { Id: "CEMENT", NameEn: "Cement", NameMn: "Өтгөн цемент", LitresPerBag: null, KgPerBag: 50, LitresPerBucket: null, KgPerCubicMetre: 1176, PlacementMassKgPerL: null, SortOrder: 20 },
  { Id: "GEL_CEMENT", NameEn: "Gel cement", NameMn: "Шингэн цемент", LitresPerBag: null, KgPerBag: 50, LitresPerBucket: null, KgPerCubicMetre: 450, PlacementMassKgPerL: null, SortOrder: 10 },
  { Id: "GRAVEL", NameEn: "Gravel", NameMn: "Хайрга", LitresPerBag: 18, KgPerBag: 25, LitresPerBucket: 20, KgPerCubicMetre: 1388.8889, PlacementMassKgPerL: null, SortOrder: 40 },
];

test("maps four Completion types to the agreed reference IDs and preserves all supplied factors", () => {
  const m = mapFillingMaterialSpecs(rows);
  assert.equal(m.clay?.id, "BENTONITE");
  assert.equal(m.clay?.kgPerBag, 25);
  assert.equal(m.clay?.litresPerBag, 20);
  assert.equal(m.clay?.placementMassKgPerL, 1.25);
  assert.equal(m.cement?.kgPerCubicMetre, 1176);
  assert.equal(m.gelCement?.kgPerCubicMetre, 450);
  assert.equal(m.gravel?.kgPerCubicMetre, 1388.8889);
  assert.equal(m.sand, undefined);
});

test("uses reference bag mass and density for theory and caliper", () => {
  const specs = mapFillingMaterialSpecs(rows);
  const material = {
    id: "m1", materialType: "clay" as const, nameEn: "Clay", nameMn: "Шавар",
    fromDepth: 0, toDepth: 10, topDepth: 0, bottomDepth: 10, intervalLength: 10,
  };
  const result = buildMaterialMeasurement(material, 200, 100, 50, specs);
  assert.ok(result);
  assert.equal(result.bagSize, 25);
  assert.equal(result.weightCaliper, 63); // 50 L * 1250 kg/m³
  assert.equal(result.bagCaliper, 3); // ceil(62.5 / 25)
});

test("does not fabricate missing specifications", () => {
  const material = { id: "s", materialType: "sand" as const, nameEn: "Sand", nameMn: "Элс", fromDepth: 0, toDepth: 10, topDepth: 0, bottomDepth: 10, intervalLength: 10 };
  assert.equal(buildMaterialMeasurement(material, 200, 100, null, mapFillingMaterialSpecs(rows)), null);
  const invalid = mapFillingMaterialSpecs([{ Id: "BENTONITE", KgPerBag: null, KgPerCubicMetre: 1250 }]);
  assert.equal(invalid.clay, undefined);
});
