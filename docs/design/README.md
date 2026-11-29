# Design references (from the Stitch pack)

Screens built in version 1.0 follow these images. Mixed style (D37): green for sign-in, consent and forms; purple accent on Home.

| Image | Used by |
| --- | --- |
| `sign-in.png` | `apps/mobile/src/screens/SignInScreen.tsx` |
| `sign-up-consent.png` | `ConsentScreen.tsx` |
| `add-bill.png` | `EntryFormScreen.tsx` |
| `home-purple.png` | `HomeScreen.tsx` (trimmed to 1.0: no AI, budgets, savings goal, snooze) |

Tokens: `apps/mobile/src/theme.ts`. Font in the pack is Plus Jakarta Sans (no Hebrew glyphs, so the app uses the system font for now).
