import { useTranslation } from "./useTranslation.ts";
import type { MessageKey } from "./messages/en.ts";
import type { MessageParams } from "./translate.ts";

/** A single localized text node for standalone static JSX labels. */
export function LocalizedText({ messageKey, params }: { messageKey: MessageKey; params?: MessageParams }) {
  const { t } = useTranslation();
  return t(messageKey, params);
}
