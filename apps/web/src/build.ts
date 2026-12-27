import { rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { loadSettings, SettingsError } from "./settings.js";
import { buildSite } from "./site.js";

const dist = fileURLToPath(new URL("../dist", import.meta.url));

try {
  const settings = loadSettings(process.env);
  rmSync(dist, { recursive: true, force: true });
  const files = buildSite(settings, dist);
  console.log(`Built ${files.length} files (${settings.env}, sales ${settings.sales ? "on" : "off"}) into apps/web/dist`);
} catch (error) {
  if (!(error instanceof SettingsError)) throw error;
  console.error(error.message);
  process.exit(1);
}
