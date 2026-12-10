import { test } from "node:test";
import assert from "node:assert/strict";

import {
  annulusVolumeLitres,
  bagCount,
  bulkDensity,
  gravelVolumeLitres,
  mixingWaterLitres,
  weightKg,
} from "./completionVolumes.ts";

/*
 * Every expected value below is read straight out of
 * Copy_of_IZO_450_056_39_B_masterfile.xlsm, so these tests pin the app
 * to the workbook rather than to my reading of it.
 */
const GEOMETRY = {
  holeLitresPerMetre: 36.60961536479421, // Completion_Instru!R7
  upperCasingLitresPerMetre: 10.028749148422017, // R8
  lowerCasingLitresPerMetre: 10.028749148422017, // R9
  crossoverDepthM: 1000, // L21, the no-crossover sentinel
};

const near = (got: number | null, want: number, label: string) =>
  assert.ok(
    got !== null && Math.abs(got - want) < 1e-9,
    `${label}: got ${got}, want ${want}`,
  );

test("head cement matches Completion_Instru!P15", () => {
  // D14 = 0 to L17 = 5
  near(annulusVolumeLitres(0, 5, GEOMETRY), 132.90433108186096, "P15");
});

test("gel cement matches P21", () => {
  // L17 = 5 to L25 = 117.465
  near(annulusVolumeLitres(5, 117.465, GEOMETRY), 2989.4171190242987, "P21");
});

test("cement d1.8 matches P28", () => {
  // L25 = 117.465 to L31 = 122.465
  near(
    annulusVolumeLitres(117.465, 122.465, GEOMETRY),
    132.90433108186096,
    "P28",
  );
});

test("clay plug matches P34", () => {
  // L31 = 122.465 to L36 = 125.465
  near(annulusVolumeLitres(122.465, 125.465, GEOMETRY), 79.74259864911659, "P34");
});

test("gravel matches P39, including the rat hole below the shoe", () => {
  // L36 = 125.465 to the shoe L47 = 140, then on to D49 = 142.
  near(
    gravelVolumeLitres(125.465, 140, 142, GEOMETRY),
    459.5721211845581,
    "P39",
  );
});

test("the rat hole is not treated as annulus", () => {
  const withRatHole = gravelVolumeLitres(125.465, 140, 142, GEOMETRY);
  const asAnnulus = annulusVolumeLitres(125.465, 142, GEOMETRY);

  assert.ok(
    withRatHole > asAnnulus,
    "below the shoe there is no casing, so the full bore counts",
  );
});

/* The crossover branches */

test("a crossover above the zone measures it all against the lower casing", () => {
  const geometry = { ...GEOMETRY, upperCasingLitresPerMetre: 5, lowerCasingLitresPerMetre: 20, crossoverDepthM: 10 };
  const volume = annulusVolumeLitres(20, 30, geometry);

  near(volume, 10 * (geometry.holeLitresPerMetre - 20), "all lower");
});

test("a crossover below the zone measures it all against the upper casing", () => {
  const geometry = { ...GEOMETRY, upperCasingLitresPerMetre: 5, lowerCasingLitresPerMetre: 20, crossoverDepthM: 100 };
  const volume = annulusVolumeLitres(20, 30, geometry);

  near(volume, 10 * (geometry.holeLitresPerMetre - 5), "all upper");
});

test("a crossover inside the zone splits it", () => {
  const geometry = { ...GEOMETRY, upperCasingLitresPerMetre: 5, lowerCasingLitresPerMetre: 20, crossoverDepthM: 25 };
  const volume = annulusVolumeLitres(20, 30, geometry);

  const expected =
    5 * (geometry.holeLitresPerMetre - 20) + 5 * (geometry.holeLitresPerMetre - 5);

  near(volume, expected, "split at the crossover");
});

test("a reversed or empty zone is zero, not negative", () => {
  assert.equal(annulusVolumeLitres(30, 20, GEOMETRY), 0);
  assert.equal(annulusVolumeLitres(20, 20, GEOMETRY), 0);
});

/* Weight, bags and water */

test("head cement weight and bags match P16 and P17", () => {
  const spec = { kgPerCubicMetre: 1176, kgPerBag: 50 }; // F21, D21
  const weight = weightKg(132.90433108186096, spec);

  near(weight, 156.2954933522685, "P16");
  near(bagCount(weight, spec), 3.1259098670453698, "P17");
});

test("gel cement weight matches P22", () => {
  const spec = { kgPerCubicMetre: 450, kgPerBag: 50 }; // F20
  near(weightKg(2989.4171190242987, spec), 1345.2377035609345, "P22");
});

test("mixing water matches P31", () => {
  near(mixingWaterLitres(156.2954933522685, 2.0985), 74.47962513808363, "P31");
});

test("gravel weight matches P40", () => {
  const spec = { kgPerCubicMetre: 1388.8888888889, kgPerBag: 25 }; // F23
  near(weightKg(459.5721211845581, spec), 638.2946127563307, "P40");
});

test("a missing density leaves the weight blank rather than zero", () => {
  assert.equal(weightKg(100, { kgPerCubicMetre: null, kgPerBag: 50 }), null);
  assert.equal(bagCount(100, { kgPerCubicMetre: 1, kgPerBag: null }), null);
  assert.equal(weightKg(null, { kgPerCubicMetre: 1176, kgPerBag: 50 }), null);
});

test("bulk density is realised over caliper, and blank without a caliper log", () => {
  near(bulkDensity(1200, 1000), 1.2, "bulk density");
  assert.equal(bulkDensity(1200, null), null);
  assert.equal(bulkDensity(1200, 0), null);
});


test("theoretical interval crossing casing bottom uses full hole below shoe", () => {
  const geo = { ...GEOMETRY, casingBottomDepthM: 140 };
  const got = annulusVolumeLitres(138, 142, geo);
  const expected = 4 * geo.holeLitresPerMetre - 2 * geo.lowerCasingLitresPerMetre;
  near(got, expected, "crosses shoe");
  near(annulusVolumeLitres(140, 142, geo), 2 * geo.holeLitresPerMetre, "open hole");
});
