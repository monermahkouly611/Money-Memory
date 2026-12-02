import { useCallback } from "react";
import { Alert, Linking } from "react-native";
import { legalPageUrl } from "../api/client";
import { useLocale } from "../i18n/LocaleProvider";

/** Opens a public legal page in the phone's browser. Arabic readers get the Hebrew page (the binding version) until a reviewed Arabic version exists. */
export function useOpenLegal(): (doc: "privacy" | "terms" | "accessibility") => void {
  const { t, locale } = useLocale();
  return useCallback(
    (doc) => {
      const url = legalPageUrl(doc, locale);
      if (!url) {
        Alert.alert(t("error.generic"));
        return;
      }
      Linking.openURL(url).catch(() => Alert.alert(t("error.generic")));
    },
    [t, locale],
  );
}
