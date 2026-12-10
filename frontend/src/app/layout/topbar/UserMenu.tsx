import { useId, type ReactNode } from "react";
import { User } from "lucide-react";

import { useCurrentUserStore } from "../../session/useCurrentUserStore.ts";
import { useTranslation } from "#shared/i18n/useTranslation.ts";
import type { CurrentUser } from "../../session/currentUser.types.ts";
import { MOCK_ACCESS_LEVEL } from "../../session/accessLevel.ts";
import {
  RECHECK_ON_OPEN_AFTER_MS,
  formatVerifiedAt,
  initials,
} from "../../session/currentUser.ts";
import { useDropdown } from "./useDropdown.ts";

/** One green for every user: the avatar identifies, it does not rank. */
const AVATAR_GREEN = "bg-[#4CC38A]";

function Avatar({
  user,
  loading,
  size,
}: {
  user: CurrentUser | null;
  loading: boolean;
  size: "sm" | "lg";
}) {
  const box = size === "sm" ? "h-9 w-9 text-[13px]" : "h-12 w-12 text-[17px]";

  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-full font-bold text-white ${AVATAR_GREEN} ${box} ${
        loading ? "animate-pulse" : ""
      }`}
    >
      {user ? initials(user) : <User size={size === "sm" ? 18 : 24} strokeWidth={2} />}
    </span>
  );
}

/** A label/value pair. Long values are cut off; the tooltip has them whole. */
function Row({ label, value, children }: { label: string; value: string; children?: ReactNode }) {
  return (
    <>
      <dt className="text-slate-500">{label}</dt>
      <dd title={value} className="min-w-0 truncate text-slate-900">
        {children ?? value}
      </dd>
    </>
  );
}

function SkeletonRows() {
  return (
    <div aria-hidden="true" className="grid grid-cols-[100px_1fr] gap-x-2 gap-y-2">
      {[0, 1, 2, 3].map((row) => (
        <div key={row} className="contents">
          <span className="h-[18px] w-16 animate-pulse rounded bg-slate-100" />
          <span className="h-[18px] animate-pulse rounded bg-slate-100" />
        </div>
      ))}
    </div>
  );
}

/**
 * The avatar at the top right, and the card it opens: who the backend
 * says you are, and when it last checked.
 *
 * Display only. Nothing here restricts anything; the backend enforces
 * permissions on every request.
 */
export function UserMenu() {
  const { t } = useTranslation();
  const user = useCurrentUserStore((state) => state.user);
  const error = useCurrentUserStore((state) => state.error);
  const checking = useCurrentUserStore((state) => state.checking);
  const verify = useCurrentUserStore((state) => state.verify);
  const dropdown = useDropdown();
  const menuId = useId();

  // No identity and no answer yet: still loading.
  const loading = !user && !error;
  const name = user ? user.displayName || user.username : undefined;

  function onTriggerClick() {
    if (!dropdown.open) {
      const age = user ? Date.now() - Date.parse(user.verifiedAt) : Infinity;
      if (!(age < RECHECK_ON_OPEN_AFTER_MS)) void verify();
    }
    dropdown.toggle();
  }

  return (
    <div className="relative">
      <button
        ref={dropdown.triggerRef}
        type="button"
        onClick={onTriggerClick}
        aria-label={t("user.info")}
        aria-haspopup="menu"
        aria-expanded={dropdown.open}
        aria-controls={dropdown.open ? menuId : undefined}
        title={name}
        className="flex rounded-full outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2"
      >
        <Avatar user={user} loading={loading} size="sm" />
      </button>

      {dropdown.open && (
        <div
          {...dropdown.panelProps}
          id={menuId}
          role="menu"
          tabIndex={-1}
          aria-label={t("user.info")}
          aria-busy={checking}
          className="absolute right-0 top-full z-50 mt-2 w-[296px] max-w-[calc(100vw-1rem)] rounded-lg border border-slate-200 bg-white p-4 text-slate-900 shadow-lg outline-none"
        >
          <div className="flex items-center gap-3">
            <Avatar user={user} loading={loading} size="lg" />
            {name ? (
              <div title={name} className="min-w-0 truncate text-[18px] font-semibold">
                {name}
              </div>
            ) : (
              loading && <span className="h-5 w-24 animate-pulse rounded bg-slate-100" />
            )}
          </div>

          <div className="my-3 border-t border-slate-200" />

          <div className="text-[13px] leading-[18px]">
            {user ? (
              <dl className="grid grid-cols-[100px_1fr] gap-x-2 gap-y-2">
                <Row label={t("user.account")} value={user.username} />
                <Row label={t("user.domain")} value={user.domain} />
                <Row label={t("user.lastVerified")} value={formatVerifiedAt(user.verifiedAt)}>
                  <time dateTime={user.verifiedAt}>{formatVerifiedAt(user.verifiedAt)}</time>
                </Row>
                <Row
                  label={t("user.accessLevel")}
                  value={user.accessLevel ?? MOCK_ACCESS_LEVEL}
                />
              </dl>
            ) : loading ? (
              <SkeletonRows />
            ) : (
              <p className="text-slate-700">{t("user.unavailableHint")}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
