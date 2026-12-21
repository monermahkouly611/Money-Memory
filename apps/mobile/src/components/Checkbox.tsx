import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Spoken label for screen readers. */
  accessibilityLabel: string;
  disabled?: boolean;
  /** Visible label content (may contain nested Text, for example a link). */
  children: ReactNode;
}

export function Checkbox({ checked, onChange, accessibilityLabel, disabled, children }: CheckboxProps) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked, disabled: disabled === true }}
      accessibilityLabel={accessibilityLabel}
      disabled={disabled}
      onPress={() => onChange(!checked)}
      style={styles.row}
    >
      <View style={[styles.box, checked && styles.boxChecked]}>
        {checked ? <Text style={styles.mark}>✓</Text> : null}
      </View>
      <Text style={styles.label}>{children}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 44,
    minWidth: 44,
    paddingVertical: 6,
  },
  box: {
    width: 24,
    height: 24,
    borderWidth: 2,
    borderColor: "#444",
    borderRadius: 4,
    alignItems: "center",
    justifyContent: "center",
    marginEnd: 12,
    backgroundColor: "#fff",
  },
  boxChecked: { backgroundColor: "#1d4ed8", borderColor: "#1d4ed8" },
  mark: { color: "#fff", fontSize: 16, fontWeight: "700" },
  label: { flex: 1, fontSize: 16, color: "#111", textAlign: "auto" },
});
