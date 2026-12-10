import { createContext } from "react";

/**
 * Whether the General Info sheet is being edited.
 *
 * Carried as context rather than threaded through every row: the
 * mandatory marker is wanted on forty-odd rows across eight cards, and
 * passing a flag to each one would be a lot of churn for a detail none
 * of them otherwise care about.
 *
 * In its own file so the row stays a components-only module and fast
 * refresh keeps working.
 */
export const GeneralInfoEditingContext = createContext(false);
