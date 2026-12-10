import type { NavItem } from "../menuItems.ts";

/**
 * A top-level entry's icon: its emoji on a 32px colored square, the
 * same size on the expanded and the collapsed rail. A disabled entry
 * dims only its tile; its label stays readable in the disabled color.
 */
export function NavIcon({ item, dimmed }: { item: NavItem; dimmed: boolean }) {
  if (!item.icon) return null;

  return (
    <span
      aria-hidden="true"
      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[16px] leading-none ${
        item.tile ?? "bg-slate-700"
      } ${dimmed ? "opacity-50" : ""}`}
    >
      {item.icon}
    </span>
  );
}

