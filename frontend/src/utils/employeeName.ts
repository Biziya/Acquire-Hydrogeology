// src/utils/employeeName.ts
//
// How an employee's name reaches the screen.
//
// HG_REF_Employee used to carry a single Name column, which every
// dropdown and every signature line read directly. That column is
// being dropped in favour of FirstName and LastName, so the display
// name is composed here instead - in one place, because there are
// sixteen call sites and they must all agree.
//
// Having it in one function is also what makes a different order
// possible later. "First Last" is the English convention; Mongolian
// commonly puts the father's name first, and a printed sheet may well
// want "Last, First". None of that is decidable here, but all of it
// is a one-function change rather than a sixteen-file one.
//
// Kept free of imports so it can be unit tested directly.

/** The parts of an employee this needs. */
export type NamedEmployee = {
  firstName?: string | null;
  lastName?: string | null;
  /**
   * The retired single-column name.
   *
   * Still read as a fallback, so the frontend can ship before the API
   * starts sending firstName and lastName and nothing shows a blank
   * signature line in between. Delete this - and the branch below -
   * once the column is gone and the API has stopped sending it.
   */
  name?: string | null;
};

function clean(value: string | null | undefined): string {
  return typeof value === "string" ? value.trim() : "";
}

/**
 * The employee's name as it should be shown.
 *
 * Returns "" rather than null for a missing employee: every call site
 * here feeds a text node or a report field that wants a string, and
 * `?? ""` at sixteen call sites is what this replaces.
 *
 * A record with only one of the two parts yields that part alone,
 * without a stray space at either end - worth caring about, because
 * these land on printed sheets beside a signature line where a
 * leading space is visible.
 */
export function employeeName(
  employee: NamedEmployee | null | undefined,
): string {
  if (!employee) return "";

  const first = clean(employee.firstName);
  const last = clean(employee.lastName);

  if (first !== "" || last !== "") {
    return [first, last].filter((part) => part !== "").join(" ");
  }

  // Older payload, before the API carried the two parts.
  return clean(employee.name);
}

/**
 * Finds an employee by id and returns their name.
 *
 * The shape every call site actually had: a list, an id off the
 * general info record, and "" when either is missing.
 */
export function employeeNameById(
  employees: readonly (NamedEmployee & { id: string })[] | null | undefined,
  id: string | null | undefined,
): string {
  if (!employees || id === null || id === undefined || id === "") return "";

  return employeeName(employees.find((employee) => employee.id === id));
}
