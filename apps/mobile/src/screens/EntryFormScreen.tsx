import { useState } from "react";
import { Alert, Pressable } from "react-native";
import { useLocale } from "../i18n/LocaleProvider";
import { parseISODate, todayISO } from "../lib/dates";
import { agorotToInputText, parseAmountToAgorot } from "../lib/money";
import {
  CATEGORIES,
  ENTRY_KINDS,
  REPEATS,
  isObligationKind,
  type Category,
  type EditTarget,
  type EntryKind,
  type Repeat,
} from "../lib/types";
import { useEntries } from "../state/EntriesProvider";
import { colors } from "../theme";
import { AppText, BackButton, Button, Card, Chip, ChipRow, Field, Screen } from "../ui/primitives";

export function EntryFormScreen({ editing, onClose }: { editing?: EditTarget; onClose: (result?: "saved" | "deleted") => void }) {
  const { t } = useLocale();
  const { obligations, transactions, save, remove } = useEntries();

  const existing = (() => {
    if (!editing) return null;
    if (editing.source === "obligation") {
      const o = obligations.find((x) => x.id === editing.id);
      return o
        ? { kind: o.kind as EntryKind, name: o.name, amountAgorot: o.amountAgorot, date: o.dueDate, category: "other" as Category, repeat: o.repeat }
        : null;
    }
    const tx = transactions.find((x) => x.id === editing.id);
    return tx
      ? { kind: tx.type as EntryKind, name: tx.name, amountAgorot: tx.amountAgorot, date: tx.date, category: tx.category, repeat: "none" as Repeat }
      : null;
  })();

  const [kind, setKind] = useState<EntryKind>(existing?.kind ?? "bill");
  const [name, setName] = useState(existing?.name ?? "");
  const [amount, setAmount] = useState(existing ? agorotToInputText(existing.amountAgorot) : "");
  const [date, setDate] = useState(existing?.date ?? todayISO());
  const [category, setCategory] = useState<Category>(existing?.category ?? "groceries");
  const [repeat, setRepeat] = useState<Repeat>(existing?.repeat ?? "none");
  const [errors, setErrors] = useState<{ name?: string; amount?: string; date?: string }>({});
  const [saving, setSaving] = useState(false);

  const obligation = isObligationKind(kind);
  // Name ideas that fit the chosen type, and for spending the chosen category.
  const suggestions = t(kind === "expense" ? `suggest.expense.${category}` : `suggest.${kind}`)
    .split("|")
    .filter((item) => item.length > 0);

  async function submit() {
    const nextErrors: { name?: string; amount?: string; date?: string } = {};
    const trimmed = name.trim();
    const agorot = parseAmountToAgorot(amount);
    if (trimmed.length === 0) nextErrors.name = t("form.errName");
    if (agorot === null) nextErrors.amount = t("form.errAmount");
    if (parseISODate(date) === null) nextErrors.date = t("form.errDate");
    setErrors(nextErrors);
    if (nextErrors.name || nextErrors.amount || nextErrors.date || agorot === null) return;
    setSaving(true);
    const ok = await save({ kind, name: trimmed, amountAgorot: agorot, date: date.trim(), category, repeat }, editing);
    setSaving(false);
    if (ok) onClose("saved");
  }

  function confirmDelete() {
    if (!editing) return;
    Alert.alert(t("form.deleteConfirm"), undefined, [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: t("common.delete"),
        style: "destructive",
        onPress: async () => {
          if (await remove(editing)) onClose("deleted");
        },
      },
    ]);
  }

  return (
    <Screen>
      <BackButton onPress={() => onClose()} />
      <AppText variant="display">{editing ? t("form.titleEdit") : t("form.titleAdd")}</AppText>

      <Card>
        <AppText variant="label">{t("form.kind")}</AppText>
        <ChipRow columns={3}>
          {ENTRY_KINDS.map((k) => (
            <Chip key={k} label={t(`kind.${k}`)} selected={k === kind} onPress={() => setKind(k)} />
          ))}
        </ChipRow>

        {kind === "expense" ? (
          <>
            <AppText variant="label">{t("form.category")}</AppText>
            <ChipRow columns={3}>
              {CATEGORIES.map((c) => (
                <Chip key={c} label={t(`category.${c}`)} selected={c === category} onPress={() => setCategory(c)} />
              ))}
            </ChipRow>
          </>
        ) : null}

        <Field
          label={t("form.name")}
          value={name}
          onChangeText={setName}
          placeholder={t("form.example", { list: suggestions.slice(0, 3).join(", ") })}
          error={errors.name}
        />
        <AppText variant="caption" color={colors.textSubtle}>
          {t("form.suggestions")}
        </AppText>
        <ChipRow>
          {suggestions.map((s) => (
            <Chip key={s} label={s} selected={name === s} onPress={() => setName(s)} />
          ))}
        </ChipRow>

        <Field
          label={t("form.amount")}
          value={amount}
          onChangeText={setAmount}
          placeholder="0.00"
          keyboardType="decimal-pad"
          error={errors.amount}
        />
        <Field
          label={obligation ? t("form.dueDate") : t("form.date")}
          value={date}
          onChangeText={setDate}
          placeholder={t("form.datePlaceholder")}
          keyboardType="numbers-and-punctuation"
          autoCapitalize="none"
          error={errors.date}
        />

        {kind === "bill" ? (
          <>
            <AppText variant="label">{t("form.repeat")}</AppText>
            <ChipRow columns={2}>
              {REPEATS.map((r) => (
                <Chip key={r} label={t(`repeat.${r}`)} selected={r === repeat} onPress={() => setRepeat(r)} />
              ))}
            </ChipRow>
          </>
        ) : null}

        {obligation ? (
          <>
            <AppText variant="label">{t("form.reminders")}</AppText>
            <AppText color={colors.textMuted}>{t("form.remindersText")}</AppText>
          </>
        ) : null}
      </Card>

      <Button label={t("form.save")} onPress={submit} disabled={saving} />
      {editing ? <Button variant="danger" label={t("common.delete")} onPress={confirmDelete} /> : null}
    </Screen>
  );
}
