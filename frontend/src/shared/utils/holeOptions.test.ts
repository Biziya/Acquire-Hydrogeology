import { test } from "node:test";
import assert from "node:assert/strict";

import {
  ambiguousHoleIds,
  buildHoleOptions,
  filterHoleOptions,
  holeFilterSummary,
  holeTypeNames,
  projectsWithHoles,
  searchTextOf,
  campaignNames,
  usableFilter,
} from "./holeOptions.ts";

import type { Project } from "#shared/types/common.types.ts";

/**
 * A hole as the acQuire's collar view view reports it: no hole name, and the
 * type as free text in holePurpose rather than a reference id.
 */
function hole(holeId: string, projectId: string, holePurpose?: string) {
  return {
    holeId,
    projectId,
    holePurpose: holePurpose ?? null,
    subPurpose: null,
    prospect: null,
    tenement: null,
    maxDepth: null,
    startDate: null,
    endDate: null,
    grid: "UTM",
    coordinateSet: "WGS84",
    x: null,
    y: null,
    z: null,
    holeStatus: null,
  } as never;
}

const MONITORING = "Monitoring";
const TECHNOLOGY = "Technology";

const projects: Project[] = [
  {
    projectId: "MZO_454",
    drillHoles: [
      hole("MZO_454_10", "MZO_454", TECHNOLOGY),
      hole("MZO_454_2", "MZO_454", MONITORING),
    ],
  },
  {
    projectId: "IZO_456",
    drillHoles: [
      hole("IZO_456_01", "IZO_456", MONITORING),
      hole("IZO_456_02", "IZO_456"),
    ],
  },
];

/* ------------------------------------------------------------------ */
/* Building the list                                                   */
/* ------------------------------------------------------------------ */

test("every hole of every project is offered", () => {
  assert.equal(buildHoleOptions(projects).length, 4);
});

test("holes sort numerically, not as text", () => {
  const ids = buildHoleOptions(projects).map((option) => option.hole.holeId);

  // MZO_454_2 before MZO_454_10, which plain text sorting gets wrong.
  assert.ok(ids.indexOf("MZO_454_2") < ids.indexOf("MZO_454_10"));
});

test("a project with no holes contributes nothing", () => {
  assert.deepEqual(buildHoleOptions([{ projectId: "EMPTY" }]), []);
  assert.deepEqual(buildHoleOptions([]), []);
});

test("the same hole is not offered twice for one project", () => {
  const duplicated: Project[] = [
    {
      projectId: "P",
      drillHoles: [hole("H1", "P"), hole("H1", "P")],
    },
  ];

  assert.equal(buildHoleOptions(duplicated).length, 1);
});

/* ------------------------------------------------------------------ */
/* The filters                                                         */
/* ------------------------------------------------------------------ */

test("the project filter keeps only that project's holes", () => {
  const filtered = filterHoleOptions(buildHoleOptions(projects), {
    projectId: "IZO_456",
  });

  assert.equal(filtered.length, 2);
  assert.ok(filtered.every((option) => option.project.projectId === "IZO_456"));
});

test("the hole type filter keeps only that type", () => {
  const filtered = filterHoleOptions(buildHoleOptions(projects), {
    holeTypeName: "Monitoring",
  });

  assert.deepEqual(filtered.map((option) => option.hole.holeId).sort(), [
    "IZO_456_01",
    "MZO_454_2",
  ]);
});

test("the two filters narrow together", () => {
  const filtered = filterHoleOptions(buildHoleOptions(projects), {
    projectId: "MZO_454",
    holeTypeName: "Monitoring",
  });

  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].hole.holeId, "MZO_454_2");
});

test("a blank filter means any", () => {
  const all = buildHoleOptions(projects);

  assert.equal(filterHoleOptions(all, {}).length, 4);
  assert.equal(
    filterHoleOptions(all, { projectId: "", holeTypeName: "" }).length,
    4,
  );
});

test("a hole with no type recorded is excluded by a type filter", () => {
  /*
   * IZO_456_02 has no hole type. It belongs in the unfiltered list but
   * cannot honestly be claimed by any particular type.
   */
  const filtered = filterHoleOptions(buildHoleOptions(projects), {
    holeTypeName: "Technology",
  });

  assert.ok(!filtered.some((option) => option.hole.holeId === "IZO_456_02"));
});

test("filters that match nothing give an empty list, not everything", () => {
  const filtered = filterHoleOptions(buildHoleOptions(projects), {
    projectId: "IZO_456",
    holeTypeName: "Technology",
  });

  assert.deepEqual(filtered, []);
});

/* ------------------------------------------------------------------ */
/* The filter choices themselves                                       */
/* ------------------------------------------------------------------ */

test("the type list holds each type once, sorted", () => {
  assert.deepEqual(holeTypeNames(buildHoleOptions(projects)), [
    "Monitoring",
    "Technology",
  ]);
});

test("the type list only offers types that would match something", () => {
  // Within IZO_456 there is no Technology hole, so it is not offered.
  const withinProject = filterHoleOptions(buildHoleOptions(projects), {
    projectId: "IZO_456",
  });

  assert.deepEqual(holeTypeNames(withinProject), ["Monitoring"]);
});

test("the project list holds each project once, sorted", () => {
  assert.deepEqual(
    projectsWithHoles(buildHoleOptions(projects)).map(
      (project) => project.projectId,
    ),
    ["IZO_456", "MZO_454"],
  );
});

/* ------------------------------------------------------------------ */
/* Showing the hole alone                                              */
/* ------------------------------------------------------------------ */

test("hole ids unique across projects need no project beside them", () => {
  assert.equal(ambiguousHoleIds(buildHoleOptions(projects)).size, 0);
});

test("a hole id shared by two projects is flagged as ambiguous", () => {
  /*
   * The dropdown shows the hole id alone. Two projects using the same
   * id would otherwise put two identical rows in front of the user, so
   * those rows keep their project.
   */
  const shared = buildHoleOptions([
    { projectId: "P1", drillHoles: [hole("SHARED", "P1")] },
    { projectId: "P2", drillHoles: [hole("SHARED", "P2")] },
  ]);

  assert.deepEqual([...ambiguousHoleIds(shared)], ["SHARED"]);
});

test("filtering to one project removes the ambiguity", () => {
  const shared = buildHoleOptions([
    { projectId: "P1", drillHoles: [hole("SHARED", "P1")] },
    { projectId: "P2", drillHoles: [hole("SHARED", "P2")] },
  ]);

  const filtered = filterHoleOptions(shared, { projectId: "P1" });

  assert.equal(ambiguousHoleIds(filtered).size, 0);
});

test("the project and type stay searchable though neither is shown", () => {
  const option = buildHoleOptions(projects).find(
    (item) => item.hole.holeId === "MZO_454_2",
  );

  assert.ok(option);

  const text = searchTextOf(option);

  assert.ok(text.includes("mzo_454_2"));
  assert.ok(text.includes("mzo_454"));
  assert.ok(text.includes("monitoring"));
});

test("a hole with no type still produces searchable text", () => {
  const option = buildHoleOptions(projects).find(
    (item) => item.hole.holeId === "IZO_456_02",
  );

  assert.ok(option);
  assert.doesNotMatch(searchTextOf(option), /undefined|null/);
});

/* ------------------------------------------------------------------ */
/* The filter summary                                                  */
/* ------------------------------------------------------------------ */

test("the summary agrees with its subject", () => {
  assert.equal(holeFilterSummary(0), "No holes match these filters.");
  assert.equal(holeFilterSummary(1), "1 hole matches these filters.");
  assert.equal(holeFilterSummary(2), "2 holes match these filters.");
  assert.equal(holeFilterSummary(17), "17 holes match these filters.");
});

/* ------------------------------------------------------------------ */
/* The view's own columns                                              */
/* ------------------------------------------------------------------ */

test("a hole with no purpose recorded is not offered as a type", () => {
  /*
   * holePurpose is free text in acQuire, so it may be blank or only
   * whitespace. Neither should become a filter option of its own.
   */
  const options = buildHoleOptions([
    {
      projectId: "P",
      drillHoles: [hole("H1", "P", "Technology"), hole("H2", "P", "   ")],
    },
  ]);

  assert.deepEqual(holeTypeNames(options), ["Technology"]);
});

test("a blank purpose is excluded by any specific type filter", () => {
  const options = buildHoleOptions([
    {
      projectId: "P",
      drillHoles: [hole("H1", "P", "Technology"), hole("H2", "P")],
    },
  ]);

  const filtered = filterHoleOptions(options, {
    holeTypeName: "Technology",
  });

  assert.deepEqual(
    filtered.map((option) => option.hole.holeId),
    ["H1"],
  );
});

test("the sub purpose and prospect are searchable too", () => {
  const options = buildHoleOptions([
    {
      projectId: "IZO_450",
      drillHoles: [
        {
          ...(hole("IZO_450_01", "IZO_450", "Technology") as object),
          subPurpose: "Injector",
          prospect: "Zuuvch",
        } as never,
      ],
    },
  ]);

  const text = searchTextOf(options[0]);

  assert.ok(text.includes("injector"));
  assert.ok(text.includes("zuuvch"));
  assert.doesNotMatch(text, /undefined|null/);
});

test("a project is listed by its code, since that is all it has", () => {
  /*
   * There is no HG_Project table any more: the list is the distinct
   * Project values in acQuire's collar view, so a project carries no
   * name of its own.
   */
  const listed = projectsWithHoles(buildHoleOptions(projects));

  assert.deepEqual(
    listed.map((project) => project.projectId),
    ["IZO_456", "MZO_454"],
  );

  assert.ok(listed.every((project) => !("projectName" in project)));
});

/* ------------------------------------------------------------------ */
/* The campaign filter                                                 */
/* ------------------------------------------------------------------ */

/** Holes across two projects, each with two campaigns. */
const campaigned = buildHoleOptions([
  {
    projectId: "IZO_450",
    drillHoles: [
      {
        ...(hole("IZO_450_01", "IZO_450", "Technology") as object),
        prospect: "Zuuvch",
      } as never,
      {
        ...(hole("IZO_450_02", "IZO_450", "Monitoring") as object),
        prospect: "Zuuvch",
      } as never,
      {
        ...(hole("IZO_450_03", "IZO_450", "Technology") as object),
        prospect: "Dulaan",
      } as never,
    ],
  },
  {
    projectId: "MZO_454",
    drillHoles: [
      {
        ...(hole("MZO_454_01", "MZO_454", "Technology") as object),
        prospect: "Baruun",
      } as never,
      {
        ...(hole("MZO_454_02", "MZO_454") as object),
        prospect: "   ",
      } as never,
    ],
  },
]);

test("the campaign list holds each prospect once, sorted", () => {
  assert.deepEqual(campaignNames(campaigned), ["Baruun", "Dulaan", "Zuuvch"]);
});

test("the campaign list follows whatever it is handed", () => {
  /*
   * Callers narrow to one project first, so the campaign box only
   * offers that project's campaigns and can never produce a
   * combination matching nothing.
   */
  const withinProject = filterHoleOptions(campaigned, {
    projectId: "IZO_450",
  });

  assert.deepEqual(campaignNames(withinProject), ["Dulaan", "Zuuvch"]);
});

test("a blank prospect is not offered as a campaign", () => {
  const withinProject = filterHoleOptions(campaigned, {
    projectId: "MZO_454",
  });

  assert.deepEqual(campaignNames(withinProject), ["Baruun"]);
});

test("the campaign filter keeps only that campaign's holes", () => {
  const filtered = filterHoleOptions(campaigned, { campaign: "Zuuvch" });

  assert.deepEqual(
    filtered.map((option) => option.hole.holeId),
    ["IZO_450_01", "IZO_450_02"],
  );
});

test("project, campaign and type narrow together", () => {
  const filtered = filterHoleOptions(campaigned, {
    projectId: "IZO_450",
    campaign: "Zuuvch",
    holeTypeName: "Technology",
  });

  assert.deepEqual(
    filtered.map((option) => option.hole.holeId),
    ["IZO_450_01"],
  );
});

test("a hole with no prospect is excluded by any specific campaign", () => {
  const filtered = filterHoleOptions(campaigned, { campaign: "Baruun" });

  assert.ok(!filtered.some((option) => option.hole.holeId === "MZO_454_02"));
});

test("a blank campaign means any", () => {
  assert.equal(filterHoleOptions(campaigned, { campaign: "" }).length, 5);
});

test("the campaign is searchable in the hole picker", () => {
  const option = campaigned.find((item) => item.hole.holeId === "IZO_450_03");

  assert.ok(option);
  assert.ok(searchTextOf(option).includes("dulaan"));
});

/* ------------------------------------------------------------------ */
/* Cascading                                                           */
/* ------------------------------------------------------------------ */

test("a filter that no longer matches gives way to any", () => {
  /*
   * Picking campaign Zuuvch then switching to project MZO_454 would
   * otherwise leave an empty table and no obvious way back.
   */
  assert.equal(usableFilter("Zuuvch", ["Baruun"]), "");
});

test("a filter that still matches is kept", () => {
  assert.equal(usableFilter("Zuuvch", ["Dulaan", "Zuuvch"]), "Zuuvch");
});

test("any stays any", () => {
  assert.equal(usableFilter("", ["Baruun"]), "");
});
