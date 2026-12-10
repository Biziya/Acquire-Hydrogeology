import { Outlet } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import { useLayoutStore } from "../../store/useLayoutStore";

export function AppLayout() {
  const sidebarCollapsed = useLayoutStore((state) => state.sidebarCollapsed);

  return (
    <div className="min-h-screen bg-slate-100">
      <Sidebar />

      <main
        className={`
          min-h-screen p-6 transition-all duration-300
          ${sidebarCollapsed ? "ml-[72px]" : "ml-[260px]"}
        `}
      >
        <Outlet />
      </main>
    </div>
  );
}
