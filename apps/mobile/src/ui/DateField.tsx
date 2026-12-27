import { useState } from "react";
import { Pressable, View } from "react-native";
import { useLocale } from "../i18n/LocaleProvider";
import { addDays, daysInMonth, formatDate, monthKey, parseISODate, toISODate, todayISO } from "../lib/dates";
import { shiftMonth } from "../lib/summary";
import { radius, spacing, TOUCH_TARGET } from "../theme";
import { makeStyles, useColors } from "../state/ThemeProvider";
import { AppText, Chip, ChipRow, Row, useDir } from "./primitives";

/** Date picker: quick choices, and a month calendar that opens on tap. Weeks start on Sunday, as in Israel. */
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
  const colors = useColors();
  const styles = useStyles();
  const { t, rtl } = useLocale();
  const dir = useDir();
  const today = todayISO();
  const valid = parseISODate(value) !== null;
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(monthKey(valid ? value : today));

  function choose(iso: string) {
    onChange(iso);
    setMonth(monthKey(iso));
    setOpen(false);
  }

  const [year = 0, monthNumber = 1] = month.split("-").map(Number);
  const blanks = new Date(Date.UTC(year, monthNumber - 1, 1)).getUTCDay();
  const cells: (number | null)[] = [
    ...Array.from({ length: blanks }, () => null),
    ...Array.from({ length: daysInMonth(year, monthNumber) }, (_, i) => i + 1),
  ];
  const quick = [
    { key: "yesterday", iso: addDays(today, -1) },
    { key: "today", iso: today },
    { key: "tomorrow", iso: addDays(today, 1) },
  ];

  return (
    <View style={styles.field}>
      <AppText variant="label">{label}</AppText>
      <Pressable
        onPress={() => setOpen((was) => !was)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`${label}: ${valid ? formatDate(value) : t("date.choose")}`}
        style={[dir.row, styles.value, error ? styles.valueError : null]}
      >
        <AppText>{valid ? formatDate(value) : t("date.choose")}</AppText>
        <AppText color={colors.textMuted}>{open ? "▴" : "▾"}</AppText>
      </Pressable>
      {error ? (
        <View accessibilityLiveRegion="polite">
          <AppText variant="caption" color={colors.error}>
            {error}
          </AppText>
        </View>
      ) : null}
      <ChipRow>
        {quick.map((q) => (
          <Chip key={q.key} label={t(`date.${q.key}`)} selected={value === q.iso} onPress={() => choose(q.iso)} />
        ))}
      </ChipRow>
      {open ? (
        <View style={styles.calendar}>
          <Row style={styles.monthRow}>
            <Arrow label={t("history.prevMonth")} glyph={rtl ? "›" : "‹"} onPress={() => setMonth(shiftMonth(month, -1))} />
            <AppText variant="heading">{`${t(`month.${monthNumber}`)} ${year}`}</AppText>
            <Arrow label={t("history.nextMonth")} glyph={rtl ? "‹" : "›"} onPress={() => setMonth(shiftMonth(month, 1))} />
          </Row>
          <View style={[dir.row, styles.grid]}>
            {t("date.weekdays")
              .split("|")
              .map((name, i) => (
                <View key={`w${i}`} style={styles.cell}>
                  <AppText variant="caption" color={colors.textMuted} style={styles.center}>
                    {name}
                  </AppText>
                </View>
              ))}
            {cells.map((day, i) => {
              if (day === null) return <View key={`b${i}`} style={styles.cell} />;
              const iso = toISODate({ y: year, m: monthNumber, d: day });
              const selected = iso === value;
              return (
                <Pressable
                  key={iso}
                  onPress={() => choose(iso)}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  accessibilityLabel={formatDate(iso)}
                  style={styles.cell}
                >
                  <View style={[styles.day, selected ? styles.daySelected : iso === today ? styles.dayToday : null]}>
                    <AppText color={selected ? colors.onPrimary : colors.text} style={styles.center}>
                      {String(day)}
                    </AppText>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}
    </View>
  );
}

function Arrow({ label, glyph, onPress }: { label: string; glyph: string; onPress: () => void }) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={styles.arrow}>
      <AppText variant="title" color={colors.accent} style={styles.center}>
        {glyph}
      </AppText>
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  field: { gap: spacing.sm },
  value: {
    minHeight: 52,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceLow,
    paddingHorizontal: spacing.lg,
    alignItems: "center",
    justifyContent: "space-between",
  },
  valueError: { borderWidth: 1, borderColor: colors.error },
  calendar: { backgroundColor: colors.surfaceLow, borderRadius: radius.md, padding: spacing.sm },
  monthRow: { justifyContent: "space-between" },
  grid: { flexWrap: "wrap" },
  cell: { width: `${100 / 7}%`, minHeight: TOUCH_TARGET, alignItems: "center", justifyContent: "center" },
  day: { width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center" },
  daySelected: { backgroundColor: colors.accent },
  dayToday: { borderWidth: 2, borderColor: colors.accent },
  center: { textAlign: "center" },
  arrow: { width: TOUCH_TARGET, height: TOUCH_TARGET, alignItems: "center", justifyContent: "center" },
}));
