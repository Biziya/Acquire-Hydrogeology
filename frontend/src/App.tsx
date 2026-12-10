import {
  createBrowserRouter,
  createRoutesFromElements,
  RouterProvider,
  Route,
  Navigate,
} from "react-router-dom";

import { AppLayout } from "./components/layout/AppLayout";
import { GeneralInfoPage } from "./pages/GeneralInfoPage";
import { DrillingInstructionPage } from "./pages/DrillingInstructionPage";
import { ReamingInstructionPage } from "./pages/ReamingInstructionPage";
import { TubingInstructionPage } from "./pages/TubingInstructionPage";
import { CompletionInstructionPage } from "./pages/CompletionInstructionPage";
import { CaliperPage } from "./pages/CaliperPage";
import { ReferenceTablesPage } from "./pages/ReferenceTablesPage";
import { AirliftPage } from "./pages/AirliftPage";
import { LogCompletionPage } from "./pages/LogCompletionPage";
import { InputReportPage } from "./pages/InputReportPage";
import { CompletionReportPage } from "./pages/CompletionReportPage";
import { FinalReportPage } from "./pages/FinalReportPage";
import { SummaryPage } from "./pages/SummaryPage";
import { ImportPage } from "./pages/ImportPage";
import { WellcadImportPage } from "./pages/WellcadImportPage";
import { WellPassportPage } from "./pages/WellPassportPage";

/*
 * A data router, created with createBrowserRouter rather than the
 * <BrowserRouter> component this file used before.
 *
 * The unsaved-changes guard relies on useBlocker, which intercepts a
 * navigation before it happens and lets the page ask the user first.
 * That is only possible in a data router, because the plain
 * <BrowserRouter> has already committed to the navigation by the time
 * a component could object; using useBlocker under it throws
 * "useBlocker must be used within a data router".
 *
 * The routes themselves are unchanged — createRoutesFromElements takes
 * exactly the same <Route> tree, so nothing about the URLs or the
 * nesting moves.
 */
const router = createBrowserRouter(
  createRoutesFromElements(
    <Route path="/" element={<AppLayout />}>
      {/* Open on the across-projects Overview; Import remains available from the menu. */}
      <Route index element={<Navigate to="/summary" replace />} />

      <Route path="well-passport" element={<WellPassportPage />} />
      <Route path="general-info" element={<GeneralInfoPage />} />

      {/* The masterfile's cross-well "following" sheet. */}
      <Route path="summary" element={<SummaryPage />} />

      {/* Masterfile import, and which holes are still missing sheets. */}
      <Route path="import" element={<ImportPage />} />
      <Route path="wellcad-import" element={<WellcadImportPage />} />

      <Route
        path="drilling-instruction/:holeId"
        element={<DrillingInstructionPage />}
      />
      <Route
        path="reaming-instruction/:holeId"
        element={<ReamingInstructionPage />}
      />
      <Route
        path="tubing-instruction/:holeId"
        element={<TubingInstructionPage />}
      />
      <Route
        path="completion-instruction/:holeId"
        element={<CompletionInstructionPage />}
      />

      <Route path="airlift" element={<AirliftPage />} />
      <Route path="airlift/:holeId" element={<AirliftPage />} />

      {/* The sidebar already linked to these four; they had no routes. */}
      <Route path="log-completion" element={<LogCompletionPage />} />
      <Route path="log-completion/:holeId" element={<LogCompletionPage />} />

      <Route path="input-report" element={<InputReportPage />} />
      <Route path="input-report/:holeId" element={<InputReportPage />} />

      <Route path="completion-report" element={<CompletionReportPage />} />
      <Route
        path="completion-report/:holeId"
        element={<CompletionReportPage />}
      />

      <Route path="final-report" element={<FinalReportPage />} />
      <Route path="final-report/:holeId" element={<FinalReportPage />} />

      {/* The masterfile's 99_Reference_Tables sheet. */}
      <Route path="reference-tables" element={<ReferenceTablesPage />} />

      <Route path="caliper" element={<CaliperPage />} />
      <Route path="caliper/:holeId" element={<CaliperPage />} />

      {/* The sidebar used to link to the misspelled path. */}
      <Route path="calliper" element={<Navigate to="/caliper" replace />} />
    </Route>,
  ),
);

function App() {
  const APP_ENV = import.meta.env.VITE_APP_ENV ?? import.meta.env.MODE;

  return (
    <>
      {APP_ENV !== "production" && (
        <span className="ml-65 flex justify-center bg-red-400 text-white font-semibold">
          {APP_ENV.toUpperCase()} ENVIRONMENT
        </span>
      )}

      <RouterProvider router={router} />
    </>
  );
}

export default App;
