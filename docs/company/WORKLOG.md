# Work log

| # | task (owner's words) | owner role | plan id | state | waiting on owner | proof |
|---|---|---|---|---|---|---|
| 1 | "Build a Money Memory APK" (set up an EAS build so the owner can install the app on Android) | Technology | - | routed | Expo account login for EAS; approve installing eas-cli | - |
| 2 | "Review the cancelme APK" (permissions and legal check of com.purchi.app) | Technology | - | closed: teacher's sample app, not ours | - | Lesson 17 transcript |
| 3 | Database expires 2026-12-25 16:54 Israel time (Render free Postgres): keep the data or move to a new database, plus a backup plan | CEO (owner's order) | - | in work: the planned step of 25 Dec did not run. A new empty free database was created on 27 Dec (closed to the internet, ends 26 Jan 2027). The old one is suspended and Render deletes it around 8 Jan | Put the new internal address in `DATABASE_URL` on Render | Render: status available, 27 Dec |
| 4 | CI on GitHub: tests on every PR to develop and main, with a Postgres test database for migrations; merge blocked when checks fail | CEO (owner's order) | - | in review (PR) | Turn on branch protection in GitHub after the CI exists | - |
| 5 | Add to D46: squash-merge and delete the branch after each merge | CEO (owner's order) | - | in review (PR) | - | - |
| 6 | Full accessibility scan of the app against IS 5568 level AA, then a fix plan | CEO (owner's order) | - | in review (PR): code scan done, 8 fixes; phone screen-reader test still open | - | - |
| 7 | App features: phone reminders, date picker, donut chart | Technology | - | held | Install the 4 approved packages | - |
| 8 | Check the app against the OWASP Top 10 and fix what is urgent; "do what you see is fit but add every change to GitHub" (27 Dec) | CEO (owner's order) | D57 | closed: merged to develop, not deployed yet | - | Tests for requests sent together, also on a real PostgreSQL in CI |
| 9 | Merge the waiting pull requests #9 to #12 into develop ("do that is best", 27 Dec) | CEO (owner's order) | - | closed | Try the app on a real phone before a release | CI green on the merged code |
