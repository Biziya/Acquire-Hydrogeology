import { useConnectionStore } from "../../session/useConnectionStore.ts";
import { useTranslation } from "#shared/i18n/useTranslation.ts";
import type { MessageKey } from "#shared/i18n/messages/en.ts";
import type { ConnectionState } from "../../session/connection.ts";
import { APP_VERSION } from "../../../version.ts";
import { Hint } from "./Hint.tsx";

/** Dot color and label per state. The label is always shown with the dot. */
const STATE: Record<ConnectionState, { labelKey: MessageKey; dot: string }> = {
  online: { labelKey: "status.online", dot: "bg-green-400" },
  offline: { labelKey: "status.offline", dot: "bg-red-400" },
};

/**
 * The bottom of the sidebar: whether the API answers, and the frontend
 * version. Collapsed, only the dot remains and the rest moves into its
 * tooltip.
 */
export function SidebarFooter({ collapsed }: { collapsed: boolean }) {
  const { t } = useTranslation();
  const state = useConnectionStore((store) => store.state);
  const browserOffline = useConnectionStore((store) => store.browserOffline);

  const meta = STATE[state];
  const label = t(meta.labelKey);
  const detail = browserOffline
    ? t("status.noInternet")
    : t(state === "online" ? "status.reachable" : "status.unreachable");
  const version = `v${APP_VERSION}`;

  const dot = <span aria-hidden="true" className={`h-2.5 w-2.5 shrink-0 rounded-full ${meta.dot}`} />;

  if (collapsed) {
    return (
      <div className="border-t border-white/10 py-3">
        <Hint
          className="flex justify-center"
          content={
            <>
              <div className="font-semibold">{label}</div>
              <div className="text-nav-sub">{detail}</div>
              <div className="text-nav-version text-nav-muted">{version}</div>
            </>
          }
        >
          <span
            tabIndex={0}
            role="status"
            aria-label={`${t("status.connection")}: ${label}. ${detail}. ${version}`}
            className="flex h-8 w-8 items-center justify-center rounded-md"
          >
            {dot}
          </span>
        </Hint>
      </div>
    );
  }

  return (
    <div className="border-t border-white/10 px-5 py-3">
      <Hint className="w-fit" content={detail}>
        <span tabIndex={0} className="flex items-center gap-2 rounded">
          {dot}
          <span role="status" className="text-nav-status font-semibold text-nav-text">
            {label}
            <span className="sr-only">. {detail}</span>
          </span>
        </span>
      </Hint>
      <div className="mt-0.5 text-nav-version font-medium text-nav-muted">{version}</div>
    </div>
  );
}
