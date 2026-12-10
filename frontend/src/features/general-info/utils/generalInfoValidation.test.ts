import { test } from "node:test";
import assert from "node:assert/strict";

import {
  blocksSave,
  summariseIssues,
  validateGeneralInfo,
  isRequiredLabel,
  requiredLabels,
} from "./generalInfoValidation.ts";

import type { GeneralInfo } from "#shared/types/generalInfo.types.ts";

const sheet = (overrides: Partial<GeneralInfo> = {}): GeneralInfo =>
  ({
    id: "gi-1",
    projectId: "PRJ-1",
    drillHoleId: "TEST_HOLE",
    clientId: "CL-1",
    rigId: "RIG-1",
    diameterId: "DIA-1",
    ...overrides,
  }) as GeneralInfo;

test("a complete sheet can be saved", () => {
  assert.equal(blocksSave(validateGeneralInfo(sheet())), false);
});

test("a missing client blocks the save and says so (TC-GEN-308)", () => {
  const issues = validateGeneralInfo(sheet({ clientId: undefined }));

  assert.equal(blocksSave(issues), true);
  assert.match(summariseIssues(issues), /Client is required/);
});

test("a client left on the placeholder counts as missing", () => {
  // The dropdown stores "" when the placeholder is chosen.
  const issues = validateGeneralInfo(sheet({ clientId: "" }));

  assert.equal(blocksSave(issues), true);
});

test("several missing fields are listed in one sentence", () => {
  const issues = validateGeneralInfo(
    sheet({ clientId: "", rigId: "", diameterId: "" }),
  );

  const message = summariseIssues(issues);

  assert.match(message, /Client/);
  assert.match(message, /Rig/);
  assert.match(message, /and Diameter/);
});

test("nothing is reported for an empty sheet, which has nothing to judge", () => {
  assert.deepEqual(validateGeneralInfo(null), []);
});

/* Numeric bounds the database enforces */

test("a negative depth blocks the save", () => {
  const issues = validateGeneralInfo(sheet({ reamingDepthInstruction: -10 }));

  assert.equal(blocksSave(issues), true);
});

test("a depth beyond DECIMAL(9,3) blocks the save rather than overflowing", () => {
  const issues = validateGeneralInfo(
    sheet({ reamingDepthInstruction: 1_000_000 }),
  );

  assert.equal(blocksSave(issues), true);
  assert.match(issues[0].message, /999999\.999/);
});

test("the largest value DECIMAL(9,3) holds is accepted", () => {
  const issues = validateGeneralInfo(
    sheet({ reamingDepthInstruction: 999999.999 }),
  );

  assert.equal(blocksSave(issues), false);
});

test("requested drilling depth is validated independently of realised depth", () => {
  const bad = validateGeneralInfo(sheet({ finalDepthInstruction: -10 }), null, 80);
  assert.equal(blocksSave(bad), true);
  assert.equal(bad[0].field, "finalDepthInstruction");

  const overflow = validateGeneralInfo(sheet({ finalDepthInstruction: 1_000_000 }));
  assert.equal(blocksSave(overflow), true);
  assert.match(overflow[0].message, /999999\.999/);

  // The requested depth can exceed the realised drilled depth.
  const requested = validateGeneralInfo(sheet({ finalDepthInstruction: 150 }), null, 100);
  assert.deepEqual(requested, []);
  assert.deepEqual(validateGeneralInfo(sheet({ finalDepthInstruction: 0 })), []);
  assert.deepEqual(validateGeneralInfo(sheet({ finalDepthInstruction: undefined })), []);
});

test("a centraliser count beyond SMALLINT blocks the save", () => {
  const issues = validateGeneralInfo(sheet({ numberOfCentraliser: 40000 }));

  assert.equal(blocksSave(issues), true);
  assert.match(issues[0].message, /32767/);
});

test("a fractional centraliser count blocks the save", () => {
  const issues = validateGeneralInfo(sheet({ numberOfCentraliser: 2.5 }));

  assert.equal(blocksSave(issues), true);
  assert.match(issues[0].message, /whole number/);
});

test("a depth of zero is accepted, because 0 m is the ground surface", () => {
  const issues = validateGeneralInfo(
    sheet({ topCoringDepth: 0, isCoring: true, bottomCoringDepth: 10 }),
  );

  assert.equal(blocksSave(issues), false);
});

/* Advisory rules */

test("reversed coring depths warn but do not block", () => {
  const issues = validateGeneralInfo(
    sheet({ isCoring: true, topCoringDepth: 50, bottomCoringDepth: 20 }),
  );

  assert.equal(blocksSave(issues), false);
  assert.equal(
    issues.some((issue) => issue.severity === "warning"),
    true,
  );
});

test("coring depths are ignored entirely when coring is off", () => {
  const issues = validateGeneralInfo(
    sheet({ isCoring: false, topCoringDepth: 50, bottomCoringDepth: 20 }),
  );

  assert.equal(issues.length, 0);
});

test("requested reaming depth may exceed realised depth without warning", () => {
  const issues = validateGeneralInfo(
    sheet({ isReaming: true, reamingDepthInstruction: 120 }),
    null,
    100,
  );
  assert.deepEqual(issues, []);
});

/* Regressions from the General Info sheet */

test("a bad centraliser count is not reported as missing", () => {
  // summariseIssues used to rebuild "<label> is required" from the
  // label whatever the cause, so a count that failed the whole-number
  // check read as missing and filling it in never cleared the message.
  const issues = validateGeneralInfo(sheet({ numberOfCentraliser: 2.5 }));

  const message = summariseIssues(issues);

  assert.match(message, /whole number/);
  assert.doesNotMatch(message, /is required/);
});

test("a genuinely missing field still says it is required", () => {
  const issues = validateGeneralInfo(sheet({ clientId: "" }));

  assert.match(summariseIssues(issues), /Client is required/);
});

test("an integer centraliser count is accepted", () => {
  // The field used to send a string, so Number.isInteger("3") was false
  // and every value failed.
  for (const count of [0, 1, 3, 32767]) {
    const issues = validateGeneralInfo(sheet({ numberOfCentraliser: count }));
    assert.equal(blocksSave(issues), false, `count ${count} should be fine`);
  }
});

test("several problems are all reported, not just the first label", () => {
  const issues = validateGeneralInfo(
    sheet({ clientId: "", numberOfCentraliser: 2.5 }),
  );

  const message = summariseIssues(issues);

  assert.match(message, /Client is required/);
  assert.match(message, /whole number/);
});

/* ------------------------------------------------------------------ */
/* The mandatory markers                                               */
/* ------------------------------------------------------------------ */

test("the mandatory set is exactly these three fields", () => {
  /*
   * Pinned so that adding a required field is a deliberate change that
   * updates this test, rather than something that quietly appears on
   * the form.
   */
  assert.deepEqual(requiredLabels(), ["Client", "Rig", "Diameter"]);
});

test("a row is marked required by the label the sheet shows", () => {
  /*
   * The asterisk is looked up by label, because that is all a row
   * knows about itself. These strings must stay in step with the
   * GeneralInfoRow labels in the cards - StakeHolderCard for Client,
   * DrillingCoringCard for the rest - so renaming a row there without
   * renaming it here fails this test rather than silently dropping
   * the marker.
   */
  assert.equal(isRequiredLabel("Client"), true);
  assert.equal(isRequiredLabel("Rig"), true);
  assert.equal(isRequiredLabel("Diameter"), true);

  /*
   * Final Depth Instruction is no longer a row on the sheet at all -
   * the depth is read-only in the top panel, from the view - so it
   * must not draw a mandatory marker anywhere.
   */
  assert.equal(isRequiredLabel("Final Depth Instruction"), false);
});

test("optional rows carry no marker", () => {
  assert.equal(isRequiredLabel("Reaming Diameter"), false);
  assert.equal(isRequiredLabel("Screen Slot"), false);
  assert.equal(isRequiredLabel("Purpose"), false);
});

test("the marker never fires on a near miss", () => {
  // "Diameter" is required; the casing and reaming ones are not.
  assert.equal(isRequiredLabel("Nominal Diameter Upper Casing"), false);
  assert.equal(isRequiredLabel("diameter"), false);
  assert.equal(isRequiredLabel(""), false);
});

test("every mandatory field is one the validator actually refuses", () => {
  // The marker and the refusal come from one list, so a field marked
  // on the form is always one that blocks the save.
  const issues = validateGeneralInfo({
    id: "",
    projectId: "P",
    drillHoleId: "H",
  });

  for (const label of requiredLabels()) {
    assert.ok(
      issues.some(
        (issue) => issue.label === label && issue.kind === "missing",
      ),
      `${label} is marked required but does not block the save`,
    );
  }
});

/* Requested reaming depth is not checked against actual collar depth. */

test("requested reaming depth remains optional and zero is valid", () => {
  assert.deepEqual(validateGeneralInfo(sheet({ isReaming: true, reamingDepthInstruction: 0 }), null, 0), []);
  assert.deepEqual(validateGeneralInfo(sheet({ isReaming: false, reamingDepthInstruction: undefined }), null, 0), []);
});

/* ------------------------------------------------------------------ */
/* The casing must agree with what the hole is for                     */
/* ------------------------------------------------------------------ */

function reducerIssues(
  generalInfo: Partial<GeneralInfo>,
  subPurpose?: string | null,
) {
  return validateGeneralInfo(
    { id: "", projectId: "P", drillHoleId: "H", ...generalInfo },
    subPurpose,
  ).filter((issue) => issue.field === "isCrossoverReducer");
}

test("a producer recorded without a reducer is flagged", () => {
  const issues = reducerIssues({ isCrossoverReducer: false }, "Producer");

  assert.equal(issues.length, 1);
  assert.equal(issues[0].severity, "warning");
  assert.match(issues[0].message, /steps/);
});

test("an injector recorded with a reducer is flagged", () => {
  const issues = reducerIssues({ isCrossoverReducer: true }, "Injector");

  assert.equal(issues.length, 1);
  assert.match(issues[0].message, /one diameter all the way down/);
});

test("a hole that agrees with its purpose is not flagged", () => {
  assert.deepEqual(reducerIssues({ isCrossoverReducer: true }, "Producer"), []);
  assert.deepEqual(reducerIssues({ isCrossoverReducer: false }, "Injector"), []);
});

test("the disagreement warns rather than blocking the save", () => {
  // A hole may genuinely be an exception; the sheet says so and lets
  // the user decide.
  const issues = validateGeneralInfo(
    {
      id: "",
      projectId: "P",
      drillHoleId: "H",
      clientId: "C",
      rigId: "R",
      diameterId: "D",
      isCrossoverReducer: false,
    },
    "Producer",
  );

  assert.equal(blocksSave(issues), false);
});

test("a sheet with no purpose to compare against is left alone", () => {
  assert.deepEqual(reducerIssues({ isCrossoverReducer: false }), []);
  assert.deepEqual(reducerIssues({ isCrossoverReducer: false }, "Observation"), []);
});

test("an unanswered reducer is not yet a disagreement", () => {
  assert.deepEqual(reducerIssues({}, "Producer"), []);
});
