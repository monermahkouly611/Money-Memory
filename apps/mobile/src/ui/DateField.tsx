import { useLocale } from "../i18n/LocaleProvider";
import { Field } from "./primitives";

/** Date input in YYYY-MM-DD form. */
export function DateField({
  label,
  value,
  onChange,
  error,
}: {
  label: string;
  value: string;
  onChange: (iso: string) => void;
  error?: string | null;
}) {
  const { t } = useLocale();
  return (
    <Field
      label={label}
      value={value}
      onChangeText={onChange}
      placeholder={t("form.datePlaceholder")}
      hint={t("form.datePlaceholder")}
      keyboardType="numbers-and-punctuation"
      autoCapitalize="none"
      error={error}
    />
  );
}
