import { NAME_MAX } from "@money-memory/shared";
import { useState } from "react";
import { Alert } from "react-native";
import { useLocale } from "../i18n/LocaleProvider";
import { isRealDate } from "../lib/summary";
import { agorotToInputText, parseAmountToAgorot } from "../lib/money";
import { useNav } from "../nav/NavProvider";
import { usePlan } from "../state/PlanProvider";
import { DateField } from "../ui/DateField";
import { Header } from "../ui/kit";
import { Button, Card, Field, Screen } from "../ui/primitives";

export function GoalFormScreen({ editingId }: { editingId?: string }) {
  const { t } = useLocale();
  const nav = useNav();
  const { goals, saveGoal, removeGoal } = usePlan();
  const existing = editingId ? goals.find((g) => g.id === editingId) : undefined;
  const [name, setName] = useState(existing?.name ?? "");
  const [target, setTarget] = useState(existing ? agorotToInputText(existing.targetAgorot) : "");
  const [date, setDate] = useState(existing?.targetDate ?? "");
  const [errors, setErrors] = useState<{ name?: string; target?: string; date?: string }>({});
  const [saving, setSaving] = useState(false);

  async function submit() {
    const next: typeof errors = {};
    const trimmed = name.trim();
    const agorot = parseAmountToAgorot(target);
    if (trimmed.length === 0) next.name = t("form.errName");
    if (agorot === null) next.target = t("form.errAmount");
    const dateText = date.trim();
    if (dateText.length > 0 && !isRealDate(dateText)) next.date = t("form.errDate");
    setErrors(next);
    if (next.name || next.target || next.date || agorot === null) return;
    setSaving(true);
    const ok = await saveGoal({ name: trimmed, targetAgorot: agorot, targetDate: dateText.length > 0 ? dateText : null }, existing?.id);
    setSaving(false);
    if (ok) {
      nav.pop();
      nav.flash("notice.goalSaved");
    }
  }

  function confirmDelete() {
    if (!existing) return;
    Alert.alert(t("goal.deleteConfirm"), undefined, [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: t("common.delete"),
        style: "destructive",
        onPress: async () => {
          if (await removeGoal(existing.id)) {
            nav.pop();
            nav.flash("notice.goalDeleted");
          }
        },
      },
    ]);
  }

  return (
    <Screen>
      <Header title={existing ? t("goal.titleEdit") : t("goal.titleNew")} onBack={() => nav.pop()} />
      <Card>
        <Field
          label={t("goal.name")}
          value={name}
          onChangeText={setName}
          placeholder={t("goal.namePlaceholder")}
          error={errors.name}
          maxLength={NAME_MAX}
          hint={name.length >= NAME_MAX ? t("form.nameMax", { max: NAME_MAX }) : undefined}
        />
        <Field
          label={t("goal.targetAmount")}
          value={target}
          onChangeText={setTarget}
          keyboardType="decimal-pad"
          placeholder="5000"
          error={errors.target}
        />
        <DateField label={t("goal.targetDateOptional")} value={date} onChange={setDate} error={errors.date} />
      </Card>
      <Button label={t("form.save")} onPress={submit} disabled={saving} />
      {existing ? <Button variant="danger" label={t("common.delete")} onPress={confirmDelete} /> : null}
    </Screen>
  );
}
