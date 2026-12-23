import { Pressable, View } from "react-native";
import { useLocale } from "../i18n/LocaleProvider";
import { makeStyles, MODE_CHOICES, useColors, useTheme } from "../state/ThemeProvider";
import { PALETTES, radius, spacing, THEME_NAMES } from "../theme";
import { SegmentedTabs } from "./kit";
import { AppText, Card, Row } from "./primitives";

/** Theme and light/dark choice on the Account screen. The whole app changes at once. */
export function AppearanceSettings() {
  const { t } = useLocale();
  const { name, mode, choose } = useTheme();
  const colors = useColors();
  const styles = useStyles();
  return (
    <Card>
      <AppText variant="heading">{t("theme.title")}</AppText>
      <Row style={styles.row}>
        {THEME_NAMES.map((theme) => {
          const swatch = PALETTES[theme].light;
          const selected = theme === name;
          return (
            <Pressable
              key={theme}
              onPress={() => choose({ name: theme })}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              accessibilityLabel={t(`theme.${theme}`)}
              style={[styles.option, selected ? styles.selected : null]}
            >
              <View style={styles.swatch}>
                <View style={[styles.half, { backgroundColor: swatch.accent }]} />
                <View style={[styles.half, { backgroundColor: swatch.accentMid }]} />
                <View style={[styles.half, { backgroundColor: swatch.pop }]} />
              </View>
              <AppText variant="label" color={selected ? colors.accent : colors.textMuted} style={styles.name}>
                {t(`theme.${theme}`)}
              </AppText>
            </Pressable>
          );
        })}
      </Row>
      <SegmentedTabs
        items={MODE_CHOICES.map((key) => ({ key, label: t(`theme.mode.${key}`) }))}
        value={mode}
        onChange={(next) => choose({ mode: next })}
      />
    </Card>
  );
}

const useStyles = makeStyles((colors) => ({
  row: { gap: spacing.sm },
  option: {
    flex: 1,
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.surfaceLow,
  },
  selected: { borderColor: colors.accent, backgroundColor: colors.accentSoft },
  swatch: { flexDirection: "row", width: 54, height: 30, borderRadius: 15, overflow: "hidden" },
  half: { flex: 1 },
  name: { textAlign: "center" },
}));
