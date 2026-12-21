/** Only a local database whose name ends with _test may be used by the tests. */
export function assertSafeTestDatabase(raw: string | undefined): string {
  if (!raw) throw new Error("TEST_DATABASE_URL is not set");
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("TEST_DATABASE_URL is not a valid URL");
  }
  const host = url.hostname.replace(/^\[|\]$/g, "");
  const dbName = decodeURIComponent(url.pathname.replace(/^\//, ""));
  if (!["localhost", "127.0.0.1", "::1"].includes(host)) {
    throw new Error("TEST_DATABASE_URL must point to localhost");
  }
  if (!dbName.endsWith("_test")) {
    throw new Error("TEST_DATABASE_URL database name must end with _test");
  }
  return raw;
}
