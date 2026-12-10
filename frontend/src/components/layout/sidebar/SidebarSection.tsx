import type { ReactNode } from "react";

import { navSectionTitle } from "./styles.ts";

/**
 * A titled group of entries. Sections after the first are set off by a
 * dashed rule; when the rail is collapsed the title goes and only the
 * rule is left to show where one group ends.
 */
export function SidebarSection({
  title,
  first,
  collapsed,
  children,
}: {
  title: string;
  first: boolean;
  collapsed: boolean;
  children: ReactNode;
}) {
  return (
    <section aria-label={title} className={first ? "" : "mt-3 border-t border-dashed border-slate-800"}>
      {collapsed ? (
        <div className="h-3" />
      ) : (
        <h2 className={`mx-[18px] mb-2 mt-6 ${navSectionTitle}`}>{title}</h2>
      )}

      {/* Less on the right: room for long labels when the scrollbar shows. */}
      <ul className={`space-y-0.5 ${collapsed ? "px-2" : "pl-2 pr-1"}`}>{children}</ul>
    </section>
  );
}
