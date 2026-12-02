import { useCallback } from "react";
import { Alert } from "react-native";
import { errorKey } from "../api/errors";
import { useLocale } from "../i18n/LocaleProvider";

/** Shows a short alert in the user's language when a server call fails. */
export function useFailAlert(): (error: unknown) => void {
  const { t } = useLocale();
  return useCallback(
    (error: unknown) => {
      Alert.alert(t("app.name"), t(errorKey(error)), [{ text: t("common.ok") }]);
    },
    [t],
  );
}
