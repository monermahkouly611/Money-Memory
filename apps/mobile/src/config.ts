// Base URL of the api. Expo inlines EXPO_PUBLIC_* variables at build time.
// Empty string when missing: the api client then returns a "network" error.
export const API_URL: string = process.env.EXPO_PUBLIC_API_URL ?? "";
