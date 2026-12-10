import type { ReactNode } from "react";
import { Link } from "react-router-dom";

/**
 * One button, four meanings.
 *
 * The pages used to colour each action differently for no reason:
 * Drilling Instruction was blue, Reaming green, Tubing yellow,
 * Completion slate, Print blue, Save green. Four links to four sibling
 * pages in four colours says they differ in kind, which they do not.
 *
 * Here the variant says what the action does to the record:
 *   primary   - the one action this screen exists for
 *   secondary - a supporting action
 *   quiet     - navigation and anything reversible
 *   danger    - destroys something
 */

type Variant = "primary" | "secondary" | "quiet" | "danger";
type Size = "sm" | "md";

const BASE =
  "inline-flex items-center justify-center gap-2 rounded-md font-semibold " +
  "transition-colors duration-150 disabled:cursor-not-allowed " +
  "disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2";

const VARIANTS: Record<Variant, string> = {
  primary:
    "bg-[var(--color-accent)] text-white hover:bg-[var(--color-accent-hover)] " +
    "focus-visible:outline-[var(--color-accent)]",

  secondary:
    "bg-[var(--color-ink)] text-white hover:bg-[#24313e] " +
    "focus-visible:outline-[var(--color-ink)]",

  quiet:
    "border border-[var(--color-rule)] bg-[var(--color-sheet)] " +
    "text-[var(--color-ink)] hover:bg-[var(--color-sheet-sunken)] " +
    "hover:border-[var(--color-rule-strong)]",

  danger:
    "border border-[color-mix(in_srgb,var(--color-danger)_35%,white)] " +
    "bg-[var(--color-danger-soft)] text-[var(--color-danger)] " +
    "hover:bg-[color-mix(in_srgb,var(--color-danger)_14%,white)]",
};

const SIZES: Record<Size, string> = {
  sm: "h-8 px-3 text-xs",
  md: "h-9 px-4 text-sm",
};

type CommonProps = {
  variant?: Variant;
  size?: Size;
  className?: string;
  children: ReactNode;
};

type ButtonProps = CommonProps & {
  onClick?: () => void;
  disabled?: boolean;
  type?: "button" | "submit";
  title?: string;
};

export function Button({
  variant = "quiet",
  size = "md",
  className = "",
  children,
  onClick,
  disabled = false,
  type = "button",
  title,
}: ButtonProps) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`${BASE} ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
    >
      {children}
    </button>
  );
}

type ButtonLinkProps = CommonProps & {
  to: string;
  title?: string;
};

export function ButtonLink({
  to,
  variant = "quiet",
  size = "md",
  className = "",
  children,
  title,
}: ButtonLinkProps) {
  return (
    <Link
      to={to}
      title={title}
      className={`${BASE} ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
    >
      {children}
    </Link>
  );
}
