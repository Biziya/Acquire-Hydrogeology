import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { navTooltip } from "./styles.ts";

/**
 * Shows `content` beside the sidebar while `children` is hovered or
 * focused. Rendered in a portal so the sidebar's overflow cannot clip it.
 *
 * `bottom` grows upward from the element (for the footer, at the bottom
 * of the window); `middle` centres it on the element (for menu rows).
 */
export function Hint({
  content,
  children,
  className,
  align = "bottom",
}: {
  content: ReactNode;
  children: ReactNode;
  className?: string;
  align?: "bottom" | "middle";
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ y: number; left: number } | null>(null);

  function show() {
    const el = wrap.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const edge = el.closest("aside")?.getBoundingClientRect().right ?? rect.right;
    setPos({
      y: align === "bottom" ? window.innerHeight - rect.bottom : rect.top + rect.height / 2,
      left: edge + 8,
    });
  }

  useEffect(() => {
    if (!pos) return;
    const hide = () => setPos(null);
    window.addEventListener("scroll", hide, true);
    return () => window.removeEventListener("scroll", hide, true);
  }, [pos]);

  return (
    <div
      ref={wrap}
      className={className}
      onMouseEnter={show}
      onMouseLeave={() => setPos(null)}
      onFocus={show}
      onBlur={() => setPos(null)}
    >
      {children}
      {pos &&
        createPortal(
          <div
            role="tooltip"
            style={
              align === "bottom"
                ? { bottom: pos.y, left: pos.left }
                : { top: pos.y, left: pos.left, transform: "translateY(-50%)" }
            }
            className={`${navTooltip} text-nav-status text-nav-text`}
          >
            {content}
          </div>,
          document.body,
        )}
    </div>
  );
}
