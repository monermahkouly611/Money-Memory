import { StyleSheet, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { HEALTH_OK } from "@money-memory/shared";

// Task 1 placeholder. Only the brand name is shown; real UI text arrives with the
// he/ar/en translation files (tasks 3 and 8). HEALTH_OK proves the shared package resolves.
export default function App() {
  return (
    <View style={styles.root} accessibilityLabel={`shared:${HEALTH_OK}`}>
      <Text style={styles.brand}>Money Memory</Text>
      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#fff" },
  brand: { fontSize: 24, fontWeight: "700" },
});
