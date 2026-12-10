import { useCallback, useEffect } from "react";
import { useBlocker } from "react-router-dom";

/**
 * Warns before unsaved edits are thrown away.
 *
 * There was no guard anywhere in the app: clicking a sidebar item with
 * edits in progress lost them silently on every page that can be edited
 * (TC-DRIL-413, TC-REAM-413, TC-TUB-410, TC-COM-409, TC-CAL-701,
 * TC-LOG-608, TC-INP-708, TC-AIR-608). The Caliper page was the worst
 * case because a LAS import is not persisted at all, so leaving the
 * page discarded the whole import (TC-CAL-104).
 *
 * Two routes out of a page need covering and they are separate APIs:
 *
 *  - moving within the app, caught by the router's own blocker;
 *  - closing or reloading the tab, caught by `beforeunload`, where the
 *    browser shows its own wording and ignores ours.
 */

type UnsavedChangesOptions = {
  /** Whether there is anything worth protecting right now. */
  isDirty: boolean;
  /** Shown in the in-app confirm. */
  message?: string;
};

export function useUnsavedChanges({
  isDirty,
  message = "You have unsaved changes. Leave the page and lose them?",
}: UnsavedChangesOptions) {
  // Closing, reloading or navigating away from the tab entirely.
  useEffect(() => {
    if (!isDirty) return;

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      // Required by older browsers; the text itself is never shown.
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  // Moving to another route inside the app.
  const blocker = useBlocker(
    useCallback(
      ({ currentLocation, nextLocation }) =>
        isDirty && currentLocation.pathname !== nextLocation.pathname,
      [isDirty],
    ),
  );

  useEffect(() => {
    if (blocker.state !== "blocked") return;

    if (window.confirm(message)) {
      blocker.proceed();
    } else {
      blocker.reset();
    }
  }, [blocker, message]);

  return {
    /** True while the confirm is up. */
    isBlocked: blocker.state === "blocked",
  };
}
