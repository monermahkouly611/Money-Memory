# Work log

| # | task (owner's words) | owner role | plan id | state | waiting on owner | proof |
|---|---|---|---|---|---|---|
| 1 | "Build a Money Memory APK" (set up an EAS build so the owner can install the app on Android) | Technology | - | routed | Expo account login for EAS; approve installing eas-cli | - |
| 2 | "Review the cancelme APK" (permissions and legal check of com.purchi.app) | Technology | - | closed: teacher's sample app, not ours | - | Lesson 17 transcript |
| 3 | Database expires 2026-12-25 16:54 Israel time (Render free Postgres): keep the data or move to a new database, plus a backup plan | CEO (owner's order) | - | closed: the server has used a new empty free database since 27 Dec 19:48 (closed to the internet). Still the 2 Dec version of the code | Pay for a database or replace this one before 26 Jan 2027 | Render log: connected, all 5 migrations applied, /health 200 |
| 4 | CI on GitHub: tests on every PR to develop and main, with a Postgres test database for migrations; merge blocked when checks fail | CEO (owner's order) | - | closed: merged 19 Dec (PR #4) | Turn on branch protection in GitHub | CI runs on every PR |
| 5 | Add to D46: squash-merge and delete the branch after each merge | CEO (owner's order) | - | closed: merged 19 Dec | - | - |
| 6 | Full accessibility scan of the app against IS 5568 level AA, then a fix plan | CEO (owner's order) | - | in work: code scan and 8 fixes merged 19 Dec (PR #5); phone screen-reader test still open | Test with a screen reader on a phone | - |
| 7 | App features: phone reminders, date picker, donut chart | Technology | - | in work: reminders and date picker merged 27 Dec (PR #10); donut chart not built | Test reminders on a real phone | Tests in apps/mobile |
| 8 | Check the app against the OWASP Top 10 and fix what is urgent; "do what you see is fit but add every change to GitHub" (27 Dec) | CEO (owner's order) | D57 | closed: merged to develop, not deployed yet | - | Tests for requests sent together, also on a real PostgreSQL in CI |
| 9 | Merge the waiting pull requests #9 to #12 into develop ("do that is best", 27 Dec) | CEO (owner's order) | - | closed | Try the app on a real phone before a release | CI green on the merged code |
| 10 | Reorganize the company, "explain what changes and do it only when I approve" (27 Dec) | CEO (owner's order) | D58 | closed: merged in PR #14 | Archive the two old company chats on the computer | Org check |
| 11 | Reminder limits on phones, moved here from the computer's work log | Technology | - | in work: iPhone part done, iOS keeps 64 scheduled reminders. Test runs until about 4 Jan; Android not tested | Tap Delivered daily; try airplane mode, restart and Do Not Disturb | Owner's test, 21 Dec, iOS 27.2.1 |
| 12 | "I paid the same bill 3 times how is that possible": paying a repeating bill must not look unpaid or let the owner pay years ahead by accident; also the paid message covers the title, and a label on Home runs into the next one | Technology | - | routed | - | Owner's screenshot and recording, 27 Dec 21:11 |
