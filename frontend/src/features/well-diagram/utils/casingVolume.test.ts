import { test } from "node:test";
import assert from "node:assert/strict";
import { calculateCasingVolume, litresPerMetre } from "./casingVolume.ts";

test("matches the masterfile's Caliper!H4 for IZO_450_056_39_B", () => {
  // No crossover, 113 mm casing, tubing bottom 140 m.
  const v = calculateCasingVolume({
    upperCasingOdMm: 113, lowerCasingOdMm: 113,
    crossoverDepthM: 1000, tubingBottomDepthM: 140, hasCrossover: false,
  });
  assert.ok(v !== null);
  assert.ok(Math.abs(v! - 1404.0248807790824) < 1e-9, `got ${v}`);
});

test("a crossover string is measured in two parts", () => {
  const v = calculateCasingVolume({
    upperCasingOdMm: 180, lowerCasingOdMm: 160,
    crossoverDepthM: 103.14, tubingBottomDepthM: 161.09, hasCrossover: true,
  });
  const expected = litresPerMetre(180) * 103.14 + litresPerMetre(160) * (161.09 - 103.14);
  assert.ok(Math.abs(v! - expected) < 1e-9);
});

test("the 1000 m sentinel does not inflate the volume", () => {
  const sentinel = calculateCasingVolume({
    upperCasingOdMm: 113, lowerCasingOdMm: 113,
    crossoverDepthM: 1000, tubingBottomDepthM: 140, hasCrossover: true,
  });
  const plain = calculateCasingVolume({
    upperCasingOdMm: 113, lowerCasingOdMm: 113,
    crossoverDepthM: 1000, tubingBottomDepthM: 140, hasCrossover: false,
  });
  assert.equal(sentinel, plain);
});

test("a missing input leaves the field blank rather than zero", () => {
  assert.equal(calculateCasingVolume({ upperCasingOdMm: null, lowerCasingOdMm: 160, crossoverDepthM: 10, tubingBottomDepthM: 100, hasCrossover: true }), null);
  assert.equal(calculateCasingVolume({ upperCasingOdMm: 180, lowerCasingOdMm: 160, crossoverDepthM: 10, tubingBottomDepthM: null, hasCrossover: true }), null);
});

import { caliperZoneVolume } from "./casingVolume.ts";

/** A 311.15 mm hole logged at 1 m steps, cumulative from the bottom. */
function syntheticLog(maxDepth: number, holeMm: number) {
  const perMetre = litresPerMetre(holeMm);
  const readings = [];

  for (let depth = 0; depth <= maxDepth; depth += 1) {
    readings.push({
      depth,
      cumulativeVolume: (maxDepth - depth) * perMetre,
    });
  }

  return readings;
}

test("a zone's annulus is the borehole less the casing in it", () => {
  const readings = syntheticLog(100, 311.15);
  const casingLpm = litresPerMetre(160);

  const volume = caliperZoneVolume({
    readings,
    zoneTopM: 20,
    zoneBottomM: 50,
    casingVolumeLitres: 30 * casingLpm,
  });

  const expected = 30 * litresPerMetre(311.15) - 30 * casingLpm;
  assert.ok(Math.abs(volume! - expected) < 1e-6, `got ${volume}`);
});

test("a boundary between readings uses the reading above it", () => {
  // XLOOKUP match mode -1, "next smaller item".
  const readings = syntheticLog(100, 311.15);

  const onGrid = caliperZoneVolume({
    readings, zoneTopM: 20, zoneBottomM: 50, casingVolumeLitres: 0,
  });
  const offGrid = caliperZoneVolume({
    readings, zoneTopM: 20.4, zoneBottomM: 50.4, casingVolumeLitres: 0,
  });

  assert.equal(onGrid, offGrid);
});

test("a missing boundary leaves the zone blank, not zero", () => {
  const readings = syntheticLog(100, 311.15);

  assert.equal(caliperZoneVolume({ readings, zoneTopM: null, zoneBottomM: 50, casingVolumeLitres: 0 }), null);
  assert.equal(caliperZoneVolume({ readings, zoneTopM: 50, zoneBottomM: 20, casingVolumeLitres: 0 }), null);
  assert.equal(caliperZoneVolume({ readings: [], zoneTopM: 0, zoneBottomM: 50, casingVolumeLitres: 0 }), null);
});

test("casing wider than the hole is a data problem, not a measurement", () => {
  const readings = syntheticLog(100, 160);

  assert.equal(
    caliperZoneVolume({ readings, zoneTopM: 0, zoneBottomM: 50, casingVolumeLitres: 50 * litresPerMetre(311.15) }),
    null,
  );
});

import { outsideDiameterForDn } from "./casingVolume.ts";

/** 99_Reference_Tables B28:D33. */
const TUBING_SIZES = [
  { nominalDn: 80, outsideMm: 88 },
  { nominalDn: 100, outsideMm: 113 },
  { nominalDn: 125, outsideMm: 140 },
  { nominalDn: 150, outsideMm: 165 },
  { nominalDn: 175, outsideMm: 195 },
];

test("DN is not OD: DN 100 is OD 113", () => {
  assert.equal(outsideDiameterForDn(100, TUBING_SIZES), 113);
  assert.equal(outsideDiameterForDn(125, TUBING_SIZES), 140);
  assert.equal(outsideDiameterForDn(80, TUBING_SIZES), 88);
});

test("an unknown DN returns null rather than the nearest size", () => {
  // XLOOKUP match mode 0 is exact. A volume computed from a guessed
  // diameter would be worse than no volume.
  assert.equal(outsideDiameterForDn(110, TUBING_SIZES), null);
  assert.equal(outsideDiameterForDn(null, TUBING_SIZES), null);
  assert.equal(outsideDiameterForDn(100, []), null);
});

test("the casing volume uses the OD, not the DN", () => {
  // Completion_Instru!R8 = PI()*POWER(Q8/2000,2)*1000, and Q8 is the OD.
  const od = outsideDiameterForDn(100, TUBING_SIZES);

  const fromOd = calculateCasingVolume({
    upperCasingOdMm: od, lowerCasingOdMm: od,
    crossoverDepthM: 1000, tubingBottomDepthM: 140, hasCrossover: false,
  });

  assert.ok(Math.abs(fromOd! - 1404.0248807790824) < 1e-9);

  // Passing the DN instead understates it by about 22 percent.
  const fromDn = calculateCasingVolume({
    upperCasingOdMm: 100, lowerCasingOdMm: 100,
    crossoverDepthM: 1000, tubingBottomDepthM: 140, hasCrossover: false,
  });

  assert.ok(fromDn! < fromOd! * 0.8, `DN gave ${fromDn}, OD gave ${fromOd}`);
});

import { casingVolumeBetween } from "./casingVolume.ts";

/* ------------------------------------------------------------------ */
/* The string carries two diameters                                    */
/* ------------------------------------------------------------------ */

/** DN125 over DN100: OD 140 above the crossover at 60 m, OD 113 below. */
const twoDiameters = {
  upperCasingLitresPerMetre: litresPerMetre(140),
  lowerCasingLitresPerMetre: litresPerMetre(113),
  crossoverDepthM: 60,
};

test("a zone wholly above the crossover is all upper casing", () => {
  assert.equal(
    casingVolumeBetween({ topM: 10, bottomM: 50, ...twoDiameters }),
    40 * litresPerMetre(140),
  );
});

test("a zone wholly below the crossover is all lower casing", () => {
  assert.equal(
    casingVolumeBetween({ topM: 80, bottomM: 120, ...twoDiameters }),
    40 * litresPerMetre(113),
  );
});

test("a zone straddling the crossover is split between the two", () => {
  const volume = casingVolumeBetween({
    topM: 40,
    bottomM: 100,
    ...twoDiameters,
  });

  // 20 m of DN125 above, 40 m of DN100 below.
  const expected = 20 * litresPerMetre(140) + 40 * litresPerMetre(113);

  assert.ok(Math.abs(volume - expected) < 1e-9);
});

test("the wider string may be at the bottom just as well as the top", () => {
  /*
   * Nothing assumes the string narrows downwards. A 160 mm lower
   * section under a 140 mm upper one is measured the same way round.
   */
  const volume = casingVolumeBetween({
    topM: 40,
    bottomM: 100,
    upperCasingLitresPerMetre: litresPerMetre(140),
    lowerCasingLitresPerMetre: litresPerMetre(160),
    crossoverDepthM: 60,
  });

  const expected = 20 * litresPerMetre(140) + 40 * litresPerMetre(160);

  assert.ok(Math.abs(volume - expected) < 1e-9);
  // The wider pipe below means more casing than a uniform 140 string.
  assert.ok(volume > 60 * litresPerMetre(140));
});

test("the no-crossover sentinel makes the whole string upper casing", () => {
  assert.equal(
    casingVolumeBetween({
      topM: 0,
      bottomM: 160,
      upperCasingLitresPerMetre: litresPerMetre(113),
      lowerCasingLitresPerMetre: litresPerMetre(140),
      crossoverDepthM: 1000,
    }),
    160 * litresPerMetre(113),
  );
});

test("a zone with no height holds no casing", () => {
  assert.equal(
    casingVolumeBetween({ topM: 50, bottomM: 50, ...twoDiameters }),
    0,
  );
  assert.equal(
    casingVolumeBetween({ topM: 50, bottomM: 20, ...twoDiameters }),
    0,
  );
});

test("the nominal DN is not the outside diameter", () => {
  /*
   * The regression this exists for: the caliper-measured annulus used
   * the nominal DN in place of the OD. DN100 is OD113, and the areas
   * go as the square, so the casing came out about a fifth light and
   * the annulus correspondingly heavy.
   */
  const byDn = litresPerMetre(100);
  const byOd = litresPerMetre(113);

  assert.ok(byOd > byDn);
  assert.ok(Math.abs(byOd / byDn - (113 / 100) ** 2) < 1e-12);

  // Over a 100 m zone that is more than 200 litres of difference.
  assert.ok(100 * (byOd - byDn) > 200);
});

test("the annulus uses the same casing term as the casing helper", () => {
  const readings = syntheticLog(100, 311.15);

  const casing = casingVolumeBetween({
    topM: 20,
    bottomM: 50,
    ...twoDiameters,
  });

  const volume = caliperZoneVolume({
    readings,
    zoneTopM: 20,
    zoneBottomM: 50,
    casingVolumeLitres: casing,
  });

  const expected = 30 * litresPerMetre(311.15) - casing;

  assert.ok(Math.abs(volume! - expected) < 1e-6);
});


test("casing volume stops at physical casing bottom, including crossover", () => {
  const partial = casingVolumeBetween({ topM: 50, bottomM: 142, casingBottomDepthM: 140, ...twoDiameters });
  const expected = 10 * litresPerMetre(140) + 80 * litresPerMetre(113);
  assert.ok(Math.abs(partial - expected) < 1e-9);
  assert.equal(casingVolumeBetween({ topM: 140, bottomM: 142, casingBottomDepthM: 140, ...twoDiameters }), 0);
});
