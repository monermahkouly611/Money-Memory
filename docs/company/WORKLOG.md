# Work log

| # | task (owner's words) | owner role | plan id | state | waiting on owner | proof |
|---|---|---|---|---|---|---|
| 1 | "Build a Money Memory APK" (set up an EAS build so the owner can install the app on Android) | Technology | - | routed | Expo account login for EAS; approve installing eas-cli | - |
| 2 | "Review the cancelme APK" (permissions and legal check of com.purchi.app) | Technology | - | closed: teacher's sample app, not ours | - | Lesson 17 transcript |
| 3 | Database expires 2026-12-25 16:54 Israel time (Render free Postgres): keep the data or move to a new database, plus a backup plan | CEO (owner's order) | - | scheduled: Render allows one free database at a time, so a new one is created right after expiry (25 Dec 17:10) and DATABASE_URL updated | - | Render API expiresAt 2026-12-25T14:54Z |
| 4 | CI on GitHub: tests on every PR to develop and main, with a Postgres test database for migrations; merge blocked when checks fail | CEO (owner's order) | - | in review (PR) | Turn on branch protection in GitHub after the CI exists | - |
| 5 | Add to D46: squash-merge and delete the branch after each merge | CEO (owner's order) | - | in review (PR) | - | - |
| 6 | Full accessibility scan of the app against IS 5568 level AA, then a fix plan | CEO (owner's order) | - | in review (PR): code scan done, 8 fixes; phone screen-reader test still open | - | - |
| 7 | App features: phone reminders, date picker, donut chart | Technology | - | held | Install the 4 approved packages | - |
