---
name: show-sessions
description: 'Installs on a Windows computer a folder with a "Show sessions" button (a run file, an undo file, a guide and a script) that shows, in the Claude app, the list of conversations from a previous account after switching accounts. Use when the computer owner writes: «show sessions», «I switched accounts and my conversations disappeared», «I moved to another Claude account», «install the show-sessions button», or asks to bring back conversations from another account to the sidebar.'
---

# show-sessions

Installs a folder with four files: the run file («Show sessions»), the undo file («Undo show»), the guide and the script.
Windows only. Talk to the owner in simple language.

## Hard limits

- This skill installs and explains. It never runs the real copy or the real undo: never run `show-sessions.ps1`
  without `-DryRun`, and never run either `.cmd` file. Only the owner double-clicks them.
- It never closes the app and never stops a process.
- It never deletes, renames or overwrites a file to get past a refusal of the install script.

## Steps

1. **Folder.** Tell the owner which folder will be used, and wait for a clear yes before creating anything:
   - a folder the owner names; otherwise
   - `D:\softwares\show-sessions` when drive D exists; otherwise
   - `%USERPROFILE%\show-sessions`.
2. **Install.** After the yes, run the script that sits in `scripts\` beside this file, with the full path of the
   approved folder:

   `powershell -NoProfile -ExecutionPolicy Bypass -File "<skill folder>\scripts\install-button.ps1" -Target "<approved folder>"`

   `-DryRun` added to this command only shows what would happen. Report the result as the script printed it.
   If it refuses, nothing is to be forced: tell the owner the reason, and use another folder only after a new yes.
3. **Optional check.** Offer the tool's own dry run and say first that it prints session titles into this chat.
   Run it only if the owner agrees:

   `powershell -NoProfile -ExecutionPolicy Bypass -File "<approved folder>\show-sessions.ps1" -DryRun`

   Add no other parameter.
4. **Explain.** Read `assets\guide.md` and explain its steps and how to undo, in simple language. The same guide is in
   the installed folder.

## Say these plainly

- The skill doesn't run the copy or the undo itself, and doesn't close the app. You do that, with a double-click.
- This is internal app behaviour that is not officially supported. It was seen working once, on 1.12.2026, and an
  update can break it.
- When the subscription's quota runs out, no skill can run. So it's worth creating the folder while Claude still
  works. Once it exists, the double-click files work without Claude.
