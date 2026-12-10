import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Wraps a save so that it reports what happened and never escapes.
 *
 * Two problems ran across every editable page. There was no success
 * message, so a save that worked looked identical to one that did
 * nothing (TC-DRIL-401, TC-REAM-401, TC-TUB-404, TC-COM-401). And the
 * save helpers re-threw after setting their error state while the click
 * handlers called them with a bare `void`, so every failed save also
 * produced an unhandled rejection in the console (TC-DRIL-407,
 * TC-REAM-407, TC-TUB-409, TC-COM-407).
 *
 * This hook owns the outcome: the caller's promise is awaited here, the
 * rejection is caught here, and the page renders `status` rather than
 * inventing its own flag.
 */

export type SaveStatus =
  | { kind: "idle" }
  | { kind: "saving" }
  | { kind: "saved"; message: string }
  | { kind: "error"; message: string };

type UseSaveStatusOptions = {
  /** Shown on success. Keep it in the past tense of the button's verb. */
  successMessage?: string;
  /** How long the success note stays up, in ms. */
  successDuration?: number;
};

export function useSaveStatus({
  successMessage = "Changes saved.",
  successDuration = 4000,
}: UseSaveStatusOptions = {}) {
  const [status, setStatus] = useState<SaveStatus>({ kind: "idle" });

  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;

    return () => {
      isMountedRef.current = false;
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  const clearStatus = useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setStatus({ kind: "idle" });
  }, []);

  /**
   * Runs the save. Resolves to true when it worked, false when it did
   * not — it never rejects, so a click handler can call it directly.
   */
  const runSave = useCallback(
    async (save: () => Promise<unknown>): Promise<boolean> => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);

      setStatus({ kind: "saving" });

      try {
        await save();

        if (!isMountedRef.current) return true;

        setStatus({ kind: "saved", message: successMessage });

        timeoutRef.current = setTimeout(() => {
          if (isMountedRef.current) setStatus({ kind: "idle" });
        }, successDuration);

        return true;
      } catch (error) {
        if (!isMountedRef.current) return false;

        setStatus({
          kind: "error",
          message:
            error instanceof Error && error.message
              ? error.message
              : "The save did not go through. Your changes are still here — try again.",
        });

        return false;
      }
    },
    [successMessage, successDuration],
  );

  return {
    status,
    isSaving: status.kind === "saving",
    runSave,
    clearStatus,
  };
}
