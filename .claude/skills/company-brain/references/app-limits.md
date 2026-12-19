# App limits (each marked with when it was observed, or "not verified"); verify in your app version

- A session nests under whoever starts it, and no tool re-parents it (a tool can only detach it to top level): observed 1.12.2026, verify in your app version
- The app lets a session start sessions only on the owner's own words in that session or on app-continued turns, not on turns opened by peer or agent messages: observed 1.12.2026, verify in your app version
- A start was also refused once while the owner was working over Remote Control: observed 1.12.2026, verify in your app version
- A cap of 5 app-started sessions running at the same time was seen: observed 1.12.2026, verify in your app version
- Changing a document (the org file included) is not a change in the app: observed 1.12.2026, verify in your app version
- Closing the app interrupts running sessions, and once it interrupted a release that was in progress: observed 1.12.2026, verify in your app version
- A cross-session message may be reported as not delivered and still arrive, so check before sending it again: observed 1.12.2026, verify in your app version
- A manager may receive a message and not pass it on, so verify with the role that was meant to get it: observed 1.12.2026, verify in your app version
- Whether an archived session can be reopened (and so whether firing a worker can be undone): not verified, observe it before relying on it
