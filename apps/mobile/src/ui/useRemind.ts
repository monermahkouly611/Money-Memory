import { useCallback } from "react";
import { Share } from "react-native";
import { useLocale } from "../i18n/LocaleProvider";
import { formatAgorot } from "../lib/money";
import type { Obligation } from "../lib/types";

/** "Remind": opens the phone's share sheet with a friendly message the person can send. The app sends nothing itself. */
export function useRemind(): (item: Obligation) => void {
  const { t } = useLocale();
  return useCallback(
    (item: Obligation) => {
      const message = t("remind.message", { name: item.name, amount: formatAgorot(item.amountAgorot) });
      Share.share({ message }).catch(() => undefined);
    },
    [t],
  );
}
