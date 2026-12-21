# How to show the conversations from your previous account

The tool copies the list of conversations (sessions) **from one account you choose** into the account you are signed in to now, so they appear in the sidebar. It works only within the same Windows user.

**Important:** this is internal app behaviour that is not officially supported. It was seen working once, on 1.12.2026. An app update can break it.

## The steps

1. In the app, sign in to the new account.
2. In the Code tab, open one new session and write a first message that is easy to recognize, for example: **This is my new account**.
3. Make sure no session is working right now. Closing the app stops running sessions.
4. Close the app from the tray by the clock (right-click the Claude icon, then Quit). Closing the window alone is not enough.
5. Double-click **Show sessions**.
6. A list of accounts appears. Next to each one is a date and its three latest titles.
7. **The target:** find the line with the session you opened in step 2 (the title is usually similar to the message you wrote). Type its number and press Enter. Usually it is the first one. If you don't see it in any line, don't continue: close the window and go back to step 1.
8. **The source:** which account to copy from. The tool suggests one. If, judging by the titles, it is the right account, type **yes**. Otherwise type the number of another account.
9. Read the summary: source, target, how many will be copied, and how many will be skipped and why. If it looks right, type **yes** and press Enter. Any other answer does nothing.
10. Open the app again and check that the conversations appear.

If the window says the app is still open, nothing was done. Close it from the tray and try again.

If only one account has conversations, the tool says there is nothing to copy and asks nothing. If you haven't done steps 1 and 2 yet, do them and run again.

If the window says the target folder changed while the question was waiting, nothing was done. Run again.

**Only conversations from the account you chose as the source are copied.** Conversations from other accounts don't come along. If you need them too, run again and choose another source.

## What won't be copied

- Archived conversations.
- Conversations you deleted, in the new account or in another account.
- Conversations that already appear in the new account. The tool doesn't update or overwrite them.
- Records that have no conversation file on the computer, or that can't be read.

Accounts with no conversations at all don't appear in the list.

## What doesn't carry over

- Groups in the sidebar.
- Tasks that ran in the background.
- You may need to reconnect connectors (connections to services).

When you continue a conversation, the usage counts against the **new account's** quota.

## How to undo

1. Make sure no session is working, and close the app from the tray.
2. Double-click **Undo show**.
3. Read which date the show is from, which folder, and how many files will be removed, and type **yes**.

- The undo starts from the **latest** show that still has something to remove. **Running the undo again** goes back to the show before it. When there is nothing left to undo, the tool says so and changes nothing.
- Only records that haven't changed since the copy are removed. A record that changed (for example after you continued the conversation) stays.
- The log files are kept in the **logs** folder next to the tool. Don't delete it, because without it you can't undo. Conversation titles are not saved in them.
- Keep all of the tool's files together in the same folder.
