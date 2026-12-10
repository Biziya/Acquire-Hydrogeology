import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
import { NumericInput } from "#shared/form/NumericInput.tsx";

import {
  buildLookupOptions,
  coerceLookupValue,
  lookupFor,
} from "../referenceLookup.ts";
import {
  codedOptionsFor,
  codedOptionsWithCurrent,
  isMultiValueColumn,
  multiOptionsWithCurrent,
  optionsFor,
  optionsWithCurrent,
  parseMultiValue,
  toggleMultiValue,
} from "../referenceColumnOptions.ts";

import type {
  ReferenceColumn,
  ReferenceRow,
  ReferenceTableDefinition,
} from "../types";

type UpdateCell = (
  rowKey: string,
  column: string,
  value: string | number | null,
) => void;

type CellContext = {
  active: ReferenceTableDefinition | undefined;
  definitions: ReferenceTableDefinition[];
  lookupRows: Record<string, ReferenceRow[]>;
  keyOf: (row: ReferenceRow) => string;
  updateCell: UpdateCell;
};

/** The editor for one cell, chosen by what the column holds. */
function renderCell(
  row: ReferenceRow,
  column: ReferenceColumn,
  { active, definitions, lookupRows, keyOf, updateCell }: CellContext,
) {
  const rowKey = keyOf(row);
  const value = row[column.name];

  const fieldClass =
    "h-8 w-full min-w-0 rounded border border-[var(--color-rule)] " +
    "bg-white px-2 text-[12px] focus:border-[var(--color-accent)]";

  /*
   * A foreign key: show the referenced table's names, store its id.
   * Checked before `options` because the two are different things -
   * options is a CHECK list where the value is the label.
   *
   * The link is either declared by the backend on the column or
   * worked out from the registry - Employee.DepartmentId can only
   * mean the table whose key column is DepartmentId. See lookupFor.
   *
   * Only when the rows are actually here. An unloaded or failed
   * lookup falls through to the plain input below, which is what
   * the column had before and still lets the id be typed - better
   * than an empty dropdown that cannot be used at all.
   */
  const lookup = active ? lookupFor(column, active.key, definitions) : null;

  if (lookup && lookupRows[lookup.table]) {
    const options = buildLookupOptions(
      lookupRows[lookup.table],
      lookup,
      value,
    );

    return (
      <select
        value={value === null || value === undefined ? "" : String(value)}
        aria-label={column.label}
        aria-invalid={column.required && !value}
        onChange={(event) =>
          updateCell(
            rowKey,
            column.name,
            coerceLookupValue(event.target.value, column.kind),
          )
        }
        className={fieldClass}
      >
        <option value="">—</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    );
  }

  /*
   * An integer column whose values are members of a C# enum, shown
   * by name. CaseType and Category on casing equipment are the two:
   * the code switches on them - the shape a joint is drawn as, and
   * how the masterfile importer finds screen and casing equipment -
   * so a number typed by hand that is not a member leaves the
   * equipment drawn as plain pipe and missing from the totals, with
   * no error anywhere.
   *
   * Checked before the text options below, because the value stored
   * is a number while the thing shown is a word.
   */
  const codedChoices = active ? codedOptionsFor(active.key, column) : null;

  if (codedChoices) {
    const choices = codedOptionsWithCurrent(codedChoices, value);

    return (
      <select
        value={value === null || value === undefined ? "" : String(value)}
        aria-label={column.label}
        onChange={(event) =>
          updateCell(
            rowKey,
            column.name,
            coerceLookupValue(event.target.value, column.kind),
          )
        }
        className={fieldClass}
      >
        <option value="">—</option>
        {choices.map((choice) => (
          <option key={choice.value} value={choice.value}>
            {choice.label}
          </option>
        ))}
      </select>
    );
  }

  /*
   * A fixed set of values: the backend's own CHECK list, or one
   * filled in locally where it does not send one yet. See
   * referenceColumnOptions.ts.
   */
  const fixedOptions = active ? optionsFor(active.key, column) : null;

  if (fixedOptions) {
    /*
     * optionsWithCurrent, not the bare list. A value already on the
     * row but missing from the list would otherwise match no option
     * at all, the browser would show the blank one, and the next
     * save of any other column on this row would write that blank
     * back - clearing a value nobody touched. That matters here:
     * Position is being narrowed to two words without anybody
     * knowing what the existing rows hold.
     */
    const choices = optionsWithCurrent(fixedOptions, value);

    /*
     * A column that holds several values at once - a person who is
     * both the hydrogeologist and the supervisor. The values live
     * comma-separated in the one text column; parseMultiValue and
     * formatMultiValue are the only two places that know that.
     *
     * `size` rather than a one-line box: a multiple <select> an
     * ordinary row high shows one option and scrolls, which gives
     * no hint that more than one can be picked.
     */
    if (active && isMultiValueColumn(active.key, column)) {
      /*
       * A column that holds several values at once - a person who
       * is both the hydrogeologist and the supervisor. The values
       * live comma-separated in the one text column;
       * parseMultiValue and toggleMultiValue are the only two
       * places that know that.
       *
       * Checkboxes rather than a multiple <select>. The select
       * needed ctrl-click, which has no affordance at all - nothing
       * on screen says more than one may be picked, and most people
       * never find out. Boxes say it by being boxes.
       */
      /*
       * multiOptionsWithCurrent, not the `choices` above: that list
       * compares the whole cell against the options, so a cell
       * holding both roles was offered "Hydrogeologist, Supervisor"
       * as a third box of its own. Here each stored value is tested
       * on its own.
       */
      const boxes = multiOptionsWithCurrent(fixedOptions, value);
      const selected = new Set(parseMultiValue(value));
      const offered = boxes.map((box) => box.value);

      return (
        <div
          role="group"
          aria-label={column.label}
          className="flex flex-wrap items-center gap-x-3 gap-y-1 py-0.5"
        >
          {boxes.map((choice) => (
            <label
              key={choice.value}
              className="flex items-center gap-1 whitespace-nowrap text-[12px]"
            >
              <input
                type="checkbox"
                checked={selected.has(choice.value)}
                onChange={(event) =>
                  updateCell(
                    rowKey,
                    column.name,
                    toggleMultiValue(
                      value,
                      choice.value,
                      event.target.checked,
                      offered,
                    ),
                  )
                }
                className="h-3.5 w-3.5 accent-[var(--color-accent)]"
              />
              {choice.label}
            </label>
          ))}
        </div>
      );
    }

    return (
      <select
        value={value === null || value === undefined ? "" : String(value)}
        aria-label={column.label}
        onChange={(event) =>
          updateCell(rowKey, column.name, event.target.value || null)
        }
        className={fieldClass}
      >
        <option value="">—</option>
        {choices.map((choice) => (
          <option key={choice.value} value={choice.value}>
            {choice.label}
          </option>
        ))}
      </select>
    );
  }

  if (column.kind === "Number" || column.kind === "Integer") {
    return (
      <NumericInput
        value={typeof value === "number" ? value : null}
        integerOnly={column.kind === "Integer"}
        aria-label={column.label}
        onChange={(next) => updateCell(rowKey, column.name, next)}
        className={`${fieldClass} tabular text-right`}
      />
    );
  }

  return (
    <input
      type="text"
      value={value === null || value === undefined ? "" : String(value)}
      maxLength={column.maxLength ?? undefined}
      aria-label={column.label}
      aria-invalid={column.required && !value}
      onChange={(event) =>
        updateCell(rowKey, column.name, event.target.value)
      }
      className={fieldClass}
    />
  );
}

type ReferenceTableGridProps = {
  active: ReferenceTableDefinition;
  rows: ReferenceRow[];
  definitions: ReferenceTableDefinition[];
  lookupRows: Record<string, ReferenceRow[]>;
  keyOf: (row: ReferenceRow) => string;
  updateCell: UpdateCell;
  removeRow: (rowKey: string) => void;
};

/** The selected table's rows, one editable cell per column. */
export function ReferenceTableGrid({
  active,
  rows,
  definitions,
  lookupRows,
  keyOf,
  updateCell,
  removeRow,
}: ReferenceTableGridProps) {
  return (
    <table className="w-full border-collapse text-[12px]">
      <thead>
        <tr className="border-b border-[var(--color-rule)]">
          {active.columns.map((column) => (
            <th
              key={column.name}
              className="px-3 py-1.5 text-left font-medium text-[var(--color-ink-muted)]"
            >
              {column.label}
              {column.required && (
                <span className="text-[var(--color-danger)]">
                  {" *"}
                </span>
              )}
            </th>
          ))}

          {active.allowDelete && <th className="w-16" />}
        </tr>
      </thead>

      <tbody>
        {rows.map((row) => {
          const rowKey = keyOf(row);

          return (
            <tr
              key={rowKey}
              className="border-b border-[var(--color-rule)] last:border-b-0"
            >
              {active.columns.map((column) => (
                <td
                  key={column.name}
                  className="px-3 py-1.5 align-top"
                >
                  {renderCell(row, column, {
                    active,
                    definitions,
                    lookupRows,
                    keyOf,
                    updateCell,
                  })}
                </td>
              ))}

              {active.allowDelete && (
                <td className="px-3 py-1.5 text-right align-top">
                  <button
                    type="button"
                    onClick={() => removeRow(rowKey)}
                    className="rounded px-1.5 py-1 text-[11px] font-medium text-[var(--color-danger)] hover:bg-[var(--color-danger-soft)]"
                  >
                    <LocalizedText messageKey="ui.remove" /></button>
                </td>
              )}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
