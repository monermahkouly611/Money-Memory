import { NAME_MAX } from "@money-memory/shared";
import { useState } from "react";
import { Alert, Text, TextInput, useWindowDimensions, View } from "react-native";
import { useLocale } from "../i18n/LocaleProvider";
import { parseISODate, todayISO } from "../lib/dates";
import { agorotToInputText, normalizeDigits, parseAmountToAgorot } from "../lib/money";
import {
  CATEGORIES,
  ENTRY_KINDS,
  REPEATS,
  isObligationKind,
  type Category,
  type EditTarget,
  type EntryDraft,
  type EntryKind,
  type Repeat,
} from "../lib/types";
import { useNav } from "../nav/NavProvider";
import { useReminders } from "../state/RemindersProvider";
import { useEntries } from "../state/EntriesProvider";
import { radius, spacing } from "../theme";
import { makeStyles, useColors } from "../state/ThemeProvider";
import { DateField } from "../ui/DateField";
import { Header, IconCircle } from "../ui/kit";
import { AppText, Button, Card, Chip, ChipRow, Field, Row, Screen } from "../ui/primitives";

const QUICK_ADD_AGOROT = [1_000, 5_000, 10_000] as const;
const MAX_AGOROT = 2_000_000_000;

/** Repeat choices that make sense for each type. A subscription never repeats "never" or weekly. */
function repeatsFor(kind: EntryKind): readonly Repeat[] {
  if (kind === "subscription") return ["monthly", "yearly"];
  if (kind === "bill") return REPEATS;
  return [];
}

type FormErrors = { name?: string; amount?: string; date?: string; installments?: string };

export function EntryFormScreen({
  editing,
  prefill,
  onClose,
}: {
  editing?: EditTarget;
  /** Values read from a bank message, for example. */
  prefill?: Partial<EntryDraft>;
  onClose: (result?: "saved" | "deleted") => void;
}) {
  const colors = useColors();
  const styles = useStyles();
  const { width } = useWindowDimensions();
  const { t } = useLocale();
  const nav = useNav();
  const { obligations, transactions, save, remove } = useEntries();

  const existing = (() => {
    if (!editing) return null;
    if (editing.source === "obligation") {
      const o = obligations.find((x) => x.id === editing.id);
      return o
        ? {
            kind: o.kind as EntryKind,
            name: o.name,
            amountAgorot: o.amountAgorot,
            date: o.dueDate,
            category: "other" as Category,
            repeat: o.repeat,
            installmentNumber: o.installmentNumber,
            installmentTotal: o.installmentTotal,
          }
        : null;
    }
    const tx = transactions.find((x) => x.id === editing.id);
    return tx
      ? {
          kind: tx.type as EntryKind,
          name: tx.name,
          amountAgorot: tx.amountAgorot,
          date: tx.date,
          category: tx.category,
          repeat: "none" as Repeat,
          installmentNumber: null,
          installmentTotal: null,
        }
      : null;
  })();

  const start: Partial<EntryDraft> = existing ?? prefill ?? {};
  const [kind, setKind] = useState<EntryKind>(start.kind ?? "bill");
  const [name, setName] = useState(start.name ?? "");
  const [amount, setAmount] = useState(start.amountAgorot ? agorotToInputText(start.amountAgorot) : "");
  const [date, setDate] = useState(start.date ?? todayISO());
  const [category, setCategory] = useState<Category>(start.category ?? "groceries");
  const [repeat, setRepeat] = useState<Repeat>(start.repeat ?? "none");
  const [plan, setPlan] = useState(start.installmentTotal != null);
  const [planNumber, setPlanNumber] = useState(start.installmentNumber != null ? String(start.installmentNumber) : "1");
  const [planTotal, setPlanTotal] = useState(start.installmentTotal != null ? String(start.installmentTotal) : "");
  const [errors, setErrors] = useState<FormErrors>({});
  const reminders = useReminders();
  const remindersOn = reminders.prefs.enabled && reminders.permission === "granted";
  const [saving, setSaving] = useState(false);

  const obligation = isObligationKind(kind);
  const isDebt = kind === "i_owe" || kind === "owed_to_me";
  const repeatChoices = repeatsFor(kind);
  // Name ideas that fit the chosen type, and for spending the chosen category.
  const suggestions = t(kind === "expense" ? `suggest.expense.${category}` : `suggest.${kind}`)
    .split("|")
    .filter((item) => item.length > 0);

  function chooseKind(next: EntryKind) {
    setKind(next);
    if (next === "subscription" && repeat !== "monthly" && repeat !== "yearly") setRepeat("monthly");
    if (next === "bill" && repeat === "yearly") setRepeat("yearly");
  }

  function addToAmount(plusAgorot: number) {
    const current = amount.trim() === "" ? 0 : parseAmountToAgorot(amount);
    // An amount that cannot be read stays as typed: adding to it would silently replace it.
    if (current === null) {
      setErrors((prev) => ({ ...prev, amount: t("form.errAmount") }));
      return;
    }
    setErrors((prev) => ({ ...prev, amount: undefined }));
    const next = current + plusAgorot;
    if (next <= MAX_AGOROT) setAmount(agorotToInputText(next));
  }

  async function submit() {
    const nextErrors: FormErrors = {};
    const trimmed = name.trim();
    const agorot = parseAmountToAgorot(amount);
    if (trimmed.length === 0) nextErrors.name = t("form.errName");
    if (agorot === null) nextErrors.amount = t("form.errAmount");
    if (parseISODate(date) === null) nextErrors.date = t("form.errDate");
    let number: number | null = null;
    let total: number | null = null;
    if (isDebt && plan) {
      number = Number(planNumber);
      total = Number(planTotal);
      const valid =
        Number.isInteger(number) && Number.isInteger(total) && total >= 2 && total <= 120 && number >= 1 && number <= total;
      if (!valid) nextErrors.installments = t("form.errInstallments");
    }
    setErrors(nextErrors);
    if (nextErrors.name || nextErrors.amount || nextErrors.date || nextErrors.installments || agorot === null) return;
    setSaving(true);
    const ok = await save(
      {
        kind,
        name: trimmed,
        amountAgorot: agorot,
        date: date.trim(),
        category,
        repeat,
        installmentNumber: number,
        installmentTotal: total,
      },
      editing,
    );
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
      <Header title={editing ? t("form.titleEdit") : t("form.titleAdd")} subtitle={t("form.subtitle")} onBack={() => onClose()} />

      {editing ? null : (
        <>
          <Row style={styles.quickRow}>
            <View style={styles.quickCard}>
              <Card style={styles.quickInner}>
                <IconCircle glyph="chat" />
                <AppText variant="heading">{t("form.pasteSms")}</AppText>
                <Button small variant="secondary" label={t("form.pasteSmsOpen")} onPress={() => nav.push({ name: "sms" })} />
              </Card>
            </View>
          </Row>
          <AppText variant="label" color={colors.textSubtle} style={styles.divider}>
            {t("form.orByHand")}
          </AppText>
        </>
      )}

      <Card>
        <AppText variant="label">{t("form.kind")}</AppText>
        {/* On a narrow phone three columns are too narrow for the longest type name. */}
        <ChipRow columns={width < 360 ? 2 : 3}>
          {ENTRY_KINDS.map((k) => (
            <Chip key={k} label={t(`kind.${k}`)} selected={k === kind} onPress={() => chooseKind(k)} />
          ))}
        </ChipRow>
      </Card>

      <Card style={styles.amountCard}>
        <AppText variant="label" color={colors.textMuted} style={styles.center}>
          {t("form.amount")}
        </AppText>
        <View style={styles.amountRow}>
          <Text style={styles.currency}>₪</Text>
          <TextInput
            value={amount}
            onChangeText={setAmount}
            placeholder="0.00"
            placeholderTextColor={colors.textSubtle}
            keyboardType="decimal-pad"
            accessibilityLabel={t("form.amount")}
            style={styles.amountInput}
          />
        </View>
        {errors.amount ? (
          <AppText variant="caption" color={colors.error} style={styles.center}>
            {errors.amount}
          </AppText>
        ) : null}
        <Row style={styles.quickAmounts}>
          {QUICK_ADD_AGOROT.map((plus) => (
            <Chip key={plus} label={`+${plus / 100}`} selected={false} onPress={() => addToAmount(plus)} />
          ))}
          <Chip label={t("form.clear")} selected={false} onPress={() => setAmount("")} />
        </Row>
      </Card>

      <Card>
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
          maxLength={NAME_MAX}
          hint={name.length >= NAME_MAX ? t("form.nameMax", { max: NAME_MAX }) : undefined}
        />
        <AppText variant="caption" color={colors.textSubtle}>
          {t("form.suggestions")}
        </AppText>
        <ChipRow>
          {suggestions.map((s) => (
            <Chip key={s} label={s} selected={name === s} onPress={() => setName(s)} />
          ))}
        </ChipRow>

        <DateField label={obligation ? t("form.dueDate") : t("form.date")} value={date} onChange={setDate} error={errors.date} />

        {repeatChoices.length > 0 ? (
          <>
            <AppText variant="label">{t("form.repeat")}</AppText>
            <ChipRow columns={2}>
              {repeatChoices.map((r) => (
                <Chip key={r} label={t(`repeat.${r}`)} selected={r === repeat} onPress={() => setRepeat(r)} />
              ))}
            </ChipRow>
          </>
        ) : null}

        {isDebt ? (
          <>
            <AppText variant="label">{t("form.installments")}</AppText>
            <ChipRow columns={2}>
              <Chip label={t("form.installmentsNo")} selected={!plan} onPress={() => setPlan(false)} />
              <Chip label={t("form.installmentsYes")} selected={plan} onPress={() => setPlan(true)} />
            </ChipRow>
            {plan ? (
              <>
                <Row style={styles.planRow}>
                  <View style={styles.planField}>
                    <Field
                      label={t("form.installmentNumber")}
                      value={planNumber}
                      onChangeText={(text) => setPlanNumber(normalizeDigits(text))}
                      keyboardType="number-pad"
                    />
                  </View>
                  <View style={styles.planField}>
                    <Field
                      label={t("form.installmentTotal")}
                      value={planTotal}
                      onChangeText={(text) => setPlanTotal(normalizeDigits(text))}
                      keyboardType="number-pad"
                      placeholder="4"
                    />
                  </View>
                </Row>
                <AppText variant="caption" color={errors.installments ? colors.error : colors.textSubtle}>
                  {errors.installments ?? t("form.installmentsHint")}
                </AppText>
              </>
            ) : null}
          </>
        ) : null}

        {obligation ? (
          <>
            <AppText variant="label">{t("form.reminders")}</AppText>
            <AppText color={colors.textMuted}>{t(remindersOn ? "form.remindersText" : "form.remindersOff")}</AppText>
            {remindersOn ? null : (
              <Button small variant="secondary" label={t("reminder.turnOn")} onPress={() => void reminders.update({ enabled: true })} />
            )}
          </>
        ) : null}
      </Card>


      <Button label={t("form.save")} onPress={submit} disabled={saving} />
      {editing ? <Button variant="danger" label={t("common.delete")} onPress={confirmDelete} /> : null}
    </Screen>
  );
}

const useStyles = makeStyles((colors) => ({
  quickRow: { gap: spacing.md },
  quickCard: { flex: 1 },
  quickInner: { alignItems: "center", gap: spacing.sm },
  divider: { textAlign: "center" },
  center: { textAlign: "center" },
  amountCard: { alignItems: "stretch" },
  amountRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.sm },
  currency: { fontSize: 28, fontWeight: "700", color: colors.accent },
  amountInput: {
    minWidth: 140,
    minHeight: 56,
    fontSize: 40,
    fontWeight: "700",
    color: colors.text,
    textAlign: "center",
  },
  quickAmounts: { justifyContent: "center", gap: spacing.sm, flexWrap: "wrap" },
  planRow: { gap: spacing.md },
  planField: { flex: 1 },
}));
