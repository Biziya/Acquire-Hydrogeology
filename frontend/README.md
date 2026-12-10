# Second pass: tests, and the bugs they found

13 files. Copy over your `frontend/` folder, keeping the structure.
`tsconfig.app.json` and `package.json` are both small, additive edits.

Run the tests with `npm test`. No new dependencies — they use Node's
own test runner and Node 22's TypeScript stripping.

    npm test     # 53 tests
    npx tsc -b   # clean

`vite build` and `oxlint` still cannot run in my container (both need
native Rust binaries), so nothing here has been seen in a browser.

## What the tests cover

| File | Tests | Covers |
|---|---|---|
| `savePayload.test.ts` | 8 | blank-to-null rules, identity fields, 0 and false surviving |
| `format.test.ts` | 13 | coordinates, depths, bags, dates, timezone, inch fractions |
| `intervalValidation.test.ts` | 18 | reversed, zero-thickness, half-filled, overlapping, depth scale |
| `generalInfoValidation.test.ts` | 14 | required fields, DECIMAL(9,3) and SMALLINT limits |

## Bugs found and fixed in this pass

**My own error, caught by cross-checking the schema.** I had set
`development.waterQuality` to `maxLength={100}`. The column is
`NVARCHAR(200)`, so I was blocking 100 characters of legitimate input.

**Eleven airlift text fields had no length limit at all.** Same class
as the truncation errors your testers logged, just not yet reported.
Limits now match the schema: well id 64, equipment types 100, sample
number 100, reception fields 200, water quality 200.

**`NumberOfCentraliser` is `SMALLINT`** and nothing guarded it. Above
32,767 the save failed with an arithmetic overflow naming no field.
Now blocked on screen, as are depths above `DECIMAL(9,3)`.

**`withBlanksAsNull` is now a tested utility** rather than a function
buried in a hook, so the identity-field rule that caused your 400 is
locked down by tests.

## What the audit ruled out

I checked all 38 foreign keys in `01_CreateTables.sql` against what the
frontend sends:

- **`TubeType` has no foreign key**, so a blank tubing type cannot
  throw the error you saw. It stores "" and shows a blank label — worth
  tidying, but not a crash.
- **`PhaseId` already converts "" to null** in `LogCompletionPage`.
- Every other FK column is set by the system, not a dropdown.

So the foreign-key exposure really was confined to General Info.

## Still untested

The tests cover pure logic only. Components, hooks and API calls have
no coverage — that needs a DOM test runner (vitest plus
@testing-library/react), which would add dependencies. Say the word if
you want that set up.
