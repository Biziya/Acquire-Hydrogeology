import { Suspense } from "react";
import { Outlet } from "react-router-dom";

import { SessionMonitor } from "./SessionMonitor.tsx";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./topbar/TopBar.tsx";
import { PageLoading } from "./RouteFallbacks";
import { useLayoutStore } from "../../store/useLayoutStore";

export function AppLayout() {
  const sidebarCollapsed = useLayoutStore((state) => state.sidebarCollapsed);

  return (
    <div className="min-h-screen bg-slate-100">
      <SessionMonitor />
      <Sidebar />

      {/*
        The top bar and the page share the column beside the rail. The
        page scrolls inside <main>, under the bar, rather than the window
        scrolling: the pages pin their own toolbars and side panels with
        `sticky top-0` / `top-6`, which then stick below the bar instead
        of sliding under it. Printing goes back to normal flow.
      */}
      <div
        className={`
          sticky top-0 flex h-screen flex-col transition-[margin] duration-200 ease-out
          print:static print:block print:h-auto
          ${sidebarCollapsed ? "min-[992px]:ml-[72px]" : "min-[992px]:ml-[260px]"}
        `}
      >
        <TopBar />

        <main className="min-h-0 flex-1 overflow-y-auto p-6 print:overflow-visible">
          <Suspense fallback={<PageLoading />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
}
