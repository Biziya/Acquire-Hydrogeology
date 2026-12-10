import { Menu } from "lucide-react";

import { useLayoutStore } from "../../../store/useLayoutStore";
import { useTranslation } from "../../../i18n/useTranslation.ts";
import { LanguageMenu } from "./LanguageMenu.tsx";
import { UserMenu } from "./UserMenu.tsx";
import { topBarButton } from "./styles.ts";

/**
 * The bar above every page: the drawer's hamburger on small screens,
 * and the language switcher and user menu on the right.
 *
 * `print:hidden`: these are controls, not part of the printed record.
 * z-[35]: above the pages' own sticky toolbars (up to z-30), so the
 * menus open over them; below the drawer's backdrop and the rail.
 */
export function TopBar() {
  const { t } = useTranslation();
  const mobileOpen = useLayoutStore((state) => state.mobileOpen);
  const setMobileOpen = useLayoutStore((state) => state.setMobileOpen);

  return (
    <header className="sticky top-0 z-[35] flex h-[60px] shrink-0 items-center gap-3 border-b border-slate-200 bg-white px-4 print:hidden">
      {/* Below 992px the rail is a drawer, opened from here. */}
      <button
        type="button"
        onClick={() => setMobileOpen(true)}
        aria-label={t("nav.openMenu")}
        aria-controls="app-sidebar"
        aria-expanded={mobileOpen}
        className={`${topBarButton} h-10 w-10 justify-center min-[992px]:hidden`}
      >
        <Menu aria-hidden="true" size={22} strokeWidth={1.5} />
      </button>
      <span className="text-[18px] font-semibold text-slate-900 min-[992px]:hidden">
        {t("ui.drillApp")}
      </span>

      <div className="ml-auto flex items-center gap-2">
        {/* On phones the user menu carries the language row instead. */}
        <LanguageMenu className="hidden sm:block" />
        <UserMenu />
      </div>
    </header>
  );
}
