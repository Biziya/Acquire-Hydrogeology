import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
import { useTranslation } from "#shared/i18n/useTranslation.ts";
import { tubingFeedbackLabels } from "#shared/i18n/tubingFeedbackLabels.ts";
import { tubingDepthExceedsInstruction } from "#shared/utils/instructionDepth.ts";

import type { TubingInstructionModel } from "../types.ts";

import type { useTubingInstruction } from "../hooks/useTubingInstruction";
import { bottomClearance, isBottomClearanceBelowMinimum } from "../utils/tubingWarnings.ts";

interface Props {
  activeTubingInstruction: TubingInstructionModel;
  instructionDepth: number | null;
  updateReportField: ReturnType<typeof useTubingInstruction>["updateReportField"];
}

/** Tubing bottom depth input, with its required/too-deep error and clearance guidance. */
export function TubingBottomDepthField({
  activeTubingInstruction,
  instructionDepth,
  updateReportField,
}: Props) {
  const { locale } = useTranslation();

  const requiresTubingBottomDepth = (activeTubingInstruction?.intervals.length ?? 0) > 0;
  const tubingBottomDepth = activeTubingInstruction?.tubingBottomDepth ?? null;
  const missingTubingBottomDepth =
    requiresTubingBottomDepth &&
    (tubingBottomDepth === null ||
      !Number.isFinite(tubingBottomDepth) ||
      tubingBottomDepth <= 0);
  const tubingBottomExceedsHole = tubingDepthExceedsInstruction(
    tubingBottomDepth,
    instructionDepth,
  );
  const tubingBottomIsInvalid =
    missingTubingBottomDepth || tubingBottomExceedsHole;
  // The proposed minimum clearance is guidance, NOT a blocker: the
  // user explicitly needs a 170 m string to meet a 170 m drawing bottom.
  const clearanceM = bottomClearance(instructionDepth, tubingBottomDepth);
  const showClearanceWarning = isBottomClearanceBelowMinimum(clearanceM);

  const tubingBottomErrorMessage = missingTubingBottomDepth
    ? "Required: enter a tubing bottom depth greater than 0 m."
    : tubingBottomExceedsHole
      ? `Tubing bottom depth cannot exceed the requested drilling depth (${instructionDepth} m).`
      : null;

  return (
    <div
      className={`rounded-xl border bg-white p-4 shadow-sm ${
        tubingBottomIsInvalid
          ? "border-red-500 ring-1 ring-red-200"
          : "border-slate-200"
      }`}
    >
      <label
        htmlFor="tubing-bottom-depth"
        className={`mb-1 block text-sm font-semibold ${
          tubingBottomIsInvalid ? "text-red-700" : "text-slate-900"
        }`}
      >
        <LocalizedText messageKey="ui.tubingBottomM" />
        {missingTubingBottomDepth && <span aria-hidden="true"> *</span>}
      </label>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <input
            id="tubing-bottom-depth"
            type="number"
            step="0.01"
            inputMode="decimal"
            min="0"
            aria-invalid={tubingBottomIsInvalid}
            aria-required={requiresTubingBottomDepth}
            aria-describedby={
              tubingBottomIsInvalid ? "tubing-bottom-depth-error" : undefined
            }
            value={tubingBottomDepth ?? ""}
            onChange={(event) => {
              const raw = event.target.value.trim();
              const parsed = raw === "" ? null : Number(raw);

              updateReportField(
                "tubingBottomDepth",
                raw === "" || !Number.isFinite(parsed) ? null : parsed,
              );
            }}
            className={`mt-1 w-full rounded-lg border px-2 py-1.5 text-sm outline-none focus:ring-2 ${
              tubingBottomIsInvalid
                ? "border-red-500 bg-red-50 text-red-900 focus:border-red-600 focus:ring-red-200"
                : "border-slate-300 focus:border-blue-500 focus:ring-blue-100"
            }`}
          />
          {tubingBottomErrorMessage && (
            <p
              id="tubing-bottom-depth-error"
              role="alert"
              className="mt-1 text-xs font-medium text-red-700"
            >
              {tubingBottomErrorMessage}
            </p>
          )}
          {showClearanceWarning && (
            <p role="status" className="mt-2 text-xs font-semibold text-red-700">
              {tubingFeedbackLabels[locale].bottomClearanceWarning(
                clearanceM?.toFixed(2) ?? "—",
              )}
            </p>
          )}
        </div>

        {/* <div className="col-span-2">
          <label className="text-xs font-medium text-slate-500">
            Description
          </label>
          <textarea
            rows={3}
            value={activeTubingInstruction.description ?? ""}
            onChange={(event) =>
              updateReportField("description", event.target.value)
            }
            className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
          />
        </div> */}
      </div>
    </div>
  );
}
