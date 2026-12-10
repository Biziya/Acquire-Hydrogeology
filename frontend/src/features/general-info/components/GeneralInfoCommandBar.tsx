import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";

import { Button } from "#shared/ui/Button.tsx";

import { summariseIssues } from "../utils/generalInfoValidation";
import type { FieldIssue } from "../utils/generalInfoValidation";

type GeneralInfoCommandBarProps = {
  isEditing: boolean;
  hasSelectedHole: boolean;
  isSaving: boolean;
  isBlocked: boolean;
  isLoading: boolean;
  issues: FieldIssue[];
  handleSave: () => void;
  handleCancel: () => void;
  startEditing: () => void;
  handlePrint: () => void;
};

/*
 * A sticky command bar rather than a block of coloured buttons.
 * While editing it carries an amber rail, which is the only place
 * the page changes colour — that is what tells you the record is
 * open for changes.
 */
export function GeneralInfoCommandBar({
  isEditing,
  hasSelectedHole,
  isSaving,
  isBlocked,
  isLoading,
  issues,
  handleSave,
  handleCancel,
  startEditing,
  handlePrint,
}: GeneralInfoCommandBarProps) {
  return (
    <header
      className={`
          sticky top-0 z-10 border-b bg-[var(--color-sheet)]/95 backdrop-blur
          print:hidden
          ${
            isEditing
              ? "border-[var(--color-amber)] shadow-[inset_0_3px_0_0_var(--color-amber)]"
              : "border-[var(--color-rule)]"
          }
        `}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3 sm:px-6">
        <div className="min-w-0">
          <h1 className="text-[15px] font-semibold leading-none text-[var(--color-ink)]">
            <LocalizedText messageKey="ui.drillholeRecord" />
          </h1>

          <p className="mt-1.5 text-[12px] leading-none text-[var(--color-ink-muted)]">
            {isEditing
              ? "Editing. Changes are not saved until you save them."
              : "The master specification every instruction sheet reads from."}
          </p>
        </div>

        {hasSelectedHole && (
          <div className="flex flex-wrap items-center gap-2">
            {isEditing ? (
              <>
                <Button
                  variant="primary"
                  onClick={handleSave}
                  disabled={isSaving || isBlocked}
                  title={isBlocked ? summariseIssues(issues) : undefined}
                >
                  {isSaving ? "Saving…" : "Save changes"}
                </Button>

                <Button
                  variant="quiet"
                  onClick={handleCancel}
                  disabled={isSaving}
                >
                  <LocalizedText messageKey="action.cancel" />
                </Button>
              </>
            ) : (
              <>
                <Button
                  variant="secondary"
                  onClick={startEditing}
                  disabled={isLoading}
                >
                  <LocalizedText messageKey="action.edit" />
                </Button>

                <Button variant="quiet" onClick={handlePrint}>
                  <LocalizedText messageKey="action.print" />
                </Button>
              </>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
