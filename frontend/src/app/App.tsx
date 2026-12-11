import { lazy } from "react";
import {
  createBrowserRouter,
  createRoutesFromElements,
  RouterProvider,
  Route,
  Navigate,
} from "react-router-dom";

import { AppLayout } from "./layout/AppLayout";
import { useLayoutStore } from "./layout/useLayoutStore";
import {
  NotFoundPage,
  PrefixRedirect,
  RouteErrorPage,
} from "./layout/RouteFallbacks";
import { LEGACY_AIRLIFT_ROUTE, WELL_TEST_ROUTES } from "./routes";

const airliftRedirect = (
  <PrefixRedirect from={LEGACY_AIRLIFT_ROUTE} to={WELL_TEST_ROUTES.airLift} />
);

/*
 * Every page is its own chunk, fetched the first time it is opened, so
 * the start page does not download the masterfile parser, the report
 * views and the rest. AppLayout's <Suspense> shows "Loading..." while a
 * chunk arrives. The pages use named exports, hence the .then().
 */
const GeneralInfoPage = lazy(() => import("#features/general-info/GeneralInfoPage.tsx").then((m) => ({ default: m.GeneralInfoPage })));
const DrillingInstructionPage = lazy(() => import("#features/drilling-instruction/DrillingInstructionPage.tsx").then((m) => ({ default: m.DrillingInstructionPage })));
const ReamingInstructionPage = lazy(() => import("#features/reaming-instruction/ReamingInstructionPage.tsx").then((m) => ({ default: m.ReamingInstructionPage })));
const TubingInstructionPage = lazy(() => import("#features/tubing-instruction/TubingInstructionPage.tsx").then((m) => ({ default: m.TubingInstructionPage })));
const CompletionInstructionPage = lazy(() => import("#features/completion-instruction/CompletionInstructionPage.tsx").then((m) => ({ default: m.CompletionInstructionPage })));
const CaliperPage = lazy(() => import("#features/caliper/CaliperPage.tsx").then((m) => ({ default: m.CaliperPage })));
const ReferenceTablesPage = lazy(() => import("#features/reference-tables/ReferenceTablesPage.tsx").then((m) => ({ default: m.ReferenceTablesPage })));
const AirliftPage = lazy(() => import("#features/airlift/AirliftPage.tsx").then((m) => ({ default: m.AirliftPage })));
const LogCompletionPage = lazy(() => import("#features/log-completion/LogCompletionPage.tsx").then((m) => ({ default: m.LogCompletionPage })));
const InputReportPage = lazy(() => import("#features/input-report/InputReportPage.tsx").then((m) => ({ default: m.InputReportPage })));
const CompletionReportPage = lazy(() => import("#features/completion-report/CompletionReportPage.tsx").then((m) => ({ default: m.CompletionReportPage })));
const FinalReportPage = lazy(() => import("#features/final-report/FinalReportPage.tsx").then((m) => ({ default: m.FinalReportPage })));
const SummaryPage = lazy(() => import("#features/summary/SummaryPage.tsx").then((m) => ({ default: m.SummaryPage })));
const ImportPage = lazy(() => import("#features/masterfile-import/ImportPage.tsx").then((m) => ({ default: m.ImportPage })));
const WellcadImportPage = lazy(() => import("#features/wellcad-import/WellcadImportPage.tsx").then((m) => ({ default: m.WellcadImportPage })));
const WellPassportPage = lazy(() => import("#features/general-info/WellPassportPage.tsx").then((m) => ({ default: m.WellPassportPage })));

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
    <Route path="/" element={<AppLayout />} errorElement={<RouteErrorPage />}>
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

      {/* Well Tests: only Air lift is built; the rest are "Soon" in the menu. */}
      <Route path={WELL_TEST_ROUTES.airLift.slice(1)} element={<AirliftPage />} />
      <Route path={`${WELL_TEST_ROUTES.airLift.slice(1)}/:holeId`} element={<AirliftPage />} />

      {/* Air lift's old address, kept for bookmarks and open tabs. */}
      <Route path={LEGACY_AIRLIFT_ROUTE.slice(1)} element={airliftRedirect} />
      <Route path={`${LEGACY_AIRLIFT_ROUTE.slice(1)}/*`} element={airliftRedirect} />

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

      <Route path="*" element={<NotFoundPage />} />
    </Route>,
  ),
);

function App() {
  const APP_ENV = import.meta.env.VITE_APP_ENV ?? import.meta.env.MODE;
  const sidebarCollapsed = useLayoutStore((state) => state.sidebarCollapsed);

  return (
    <>
      {APP_ENV !== "production" && (
        /* Sits beside the rail like the page does: full width under 992px. */
        <span
          className={`flex justify-center bg-red-400 font-semibold text-white transition-[margin] duration-200 ease-out ${
            sidebarCollapsed ? "min-[992px]:ml-[72px]" : "min-[992px]:ml-[260px]"
          }`}
        >
          {APP_ENV.toUpperCase()} ENVIRONMENT
        </span>
      )}

      <RouterProvider router={router} />
    </>
  );
}

export default App;
